import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { createRoutes, routerFuture, type RootLoader } from '../../app/routes';
import { sortByOrder } from '../../content/selectors';
import { initialProgress, useProgress } from '../../store/progress';
import { useUi } from '../../store/ui';
import { realContent, rootData } from '../../test/content';

const content = realContent();
const allStops: RootLoader = async () => rootData(content);

function renderAt(path: string, loader: RootLoader = allStops) {
  const router = createMemoryRouter(createRoutes(loader), {
    initialEntries: [path],
    future: routerFuture,
  });
  render(<RouterProvider router={router} future={{ v7_startTransition: true }} />);
  return router;
}

function complete(count: number) {
  const completed = sortByOrder(content.stops)
    .slice(0, count)
    .map((s) => s.id);
  useProgress.setState({ completed, story: { completed, visited: completed } });
}

afterEach(() => {
  useProgress.setState(initialProgress());
  useUi.setState({ lastRegion: null, timelineYear: null });
});

describe('MapPage', () => {
  it('opens on the region of the next stop', async () => {
    const router = renderAt('/map');
    expect(await screen.findByRole('heading', { level: 1, name: 'Philippines' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/region/philippines');
  });

  it('separates the Manila cluster into individual pins at the closest zoom', async () => {
    const user = userEvent.setup();
    renderAt('/region/philippines');
    const cluster = await screen.findByRole('button', {
      name: /^8 Calamba.*Bagumbayan stops$/,
    });
    await user.click(cluster);
    expect(cluster).toHaveAttribute('aria-expanded', 'true');

    const zoomIn = screen.getByRole('button', { name: 'Zoom in' });
    for (let step = 0; step < 3; step += 1) await user.click(zoomIn);
    expect(zoomIn).toBeDisabled();

    expect(cluster).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Calamba, 1861, current stop' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Calamba, 1887, Locked' })).toBeVisible();
    const bagumbayan = screen.getByRole('button', { name: 'Bagumbayan, Locked' });
    await user.click(bagumbayan);
    expect(screen.getByRole('status')).toHaveTextContent('Finish the previous stop first.');

    const zoomOut = screen.getByRole('button', { name: 'Zoom out' });
    for (let step = 0; step < 3; step += 1) await user.click(zoomOut);
    expect(screen.getByRole('button', { name: /^8 Calamba.*Bagumbayan stops$/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('Story mode: locked pins are buttons that explain why (FR-13, FR-18)', async () => {
    const user = userEvent.setup();
    renderAt('/region/europe');
    const pin = await screen.findByRole('button', { name: 'Locked stop, 1888' });
    await user.click(pin);
    expect(screen.getByRole('status')).toHaveTextContent('Finish the previous stop first.');
  });

  it('Free explore opens every pin as a link (GD-2)', async () => {
    useProgress.getState().setMode('free');
    renderAt('/region/europe');
    // Wait for content to load by finding a known element
    await screen.findByRole('heading', { level: 1, name: 'Europe' });
    // All pins are accessible in Free mode
    expect(screen.getByRole('link', { name: 'Berlin, 1887, open' })).toHaveAttribute(
      'href',
      '/stop/berlin-1887',
    );
    expect(screen.queryByRole('button', { name: /^Locked stop/ })).toBeNull();
  });

  it('keeps Bagumbayan locked in the Story journey after finishing it in Free explore', async () => {
    complete(3);
    const finalStop = sortByOrder(content.stops).at(-1);
    if (!finalStop) throw new Error('missing final stop');
    const { setMode, complete: finish } = useProgress.getState();
    setMode('free');
    finish(finalStop, { quiet: true });
    setMode('story');

    const router = renderAt('/region/philippines');
    const heading = await screen.findByRole('heading', { name: 'Journey' });
    const journey = heading.parentElement as HTMLElement;
    const row = within(journey).getByRole('button', { name: 'Bagumbayan' }).closest('li');
    expect(row).toHaveTextContent('Locked');
    expect(row?.querySelector('svg path')).toBeInTheDocument();
    expect(
      within(journey).getByRole('link', { name: 'Santo Tomas' }).closest('li'),
    ).toHaveTextContent('Now');
    await router.navigate('/stop/bagumbayan-1896');
    expect(await screen.findByRole('heading', { name: 'This stop is still locked' })).toBeVisible();
  });

  it('shows done, current and locked pins for seeded progress (FR-12)', async () => {
    complete(5); // up to Barcelona
    renderAt('/region/europe');
    expect(await screen.findByRole('link', { name: 'Barcelona, 1882, completed' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Madrid, 1882, current stop' })).toBeVisible();
    expect(screen.getAllByRole('button', { name: /^Locked stop/ }).length).toBeGreaterThan(0);
  });

  it('side panel: next stop card and journey list (FR-17)', async () => {
    complete(10); // next stop: Berlin
    renderAt('/region/europe');
    expect(await screen.findByRole('heading', { name: 'Berlin · 1887' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Enter Berlin ▶' })).toHaveAttribute(
      'href',
      '/stop/berlin-1887',
    );
    const journey = screen.getByRole('heading', { name: 'Journey' }).parentElement as HTMLElement;
    expect(within(journey).getAllByRole('listitem')).toHaveLength(13);
  });

  it('shows "Content coming soon" when no stops may be shown (FR-62)', async () => {
    renderAt('/region/europe', async () => rootData(content, []));
    expect(await screen.findByRole('heading', { name: 'Content coming soon' })).toBeVisible();
    expect(screen.queryByRole('link', { name: /Enter/ })).toBeNull();
  });

  it('explains an unknown region', async () => {
    renderAt('/region/atlantis');
    expect(
      await screen.findByRole('heading', { name: 'That place is not on the map' }),
    ).toBeVisible();
  });

  it('Story mode: Barcelona unlocks Europe and leaves Asia and America locked on both tab bars', async () => {
    complete(4);
    useUi.setState({ lastRegion: 'asia' });
    renderAt('/map');
    await screen.findByRole('heading', { level: 1, name: 'Europe' });
    const navs = screen.getAllByRole('navigation', { name: 'Regions' });
    expect(navs).toHaveLength(2);
    for (const nav of navs) {
      const tabs = within(nav);
      expect(tabs.getAllByRole('link')).toHaveLength(2);
      expect(tabs.getByRole('link', { name: /Europe/ })).toHaveAttribute('aria-current', 'page');
      expect(tabs.getByText('Asia')).toHaveAttribute('aria-disabled', 'true');
      expect(tabs.getByText('America')).toHaveAttribute('aria-disabled', 'true');
    }
  });

  it('Free explore: all regions are accessible', async () => {
    complete(5); // same progress
    useProgress.getState().setMode('free');
    renderAt('/region/europe');
    // Wait for content to load
    await screen.findByRole('heading', { level: 1, name: 'Europe' });
    // In Free mode, all regions should be accessible (not locked)
    // Use the first nav element (there are duplicates in jsdom)
    const navs = screen.getAllByRole('navigation', { name: 'Regions' });
    const nav = navs[0] as HTMLElement;
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(4); // All 4 regions now linked
  });
});
