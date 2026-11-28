import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { realContent, rootData } from '../test/content';
import { createRoutes, routerFuture, type RootLoader } from './routes';

const content = realContent();

function renderAt(path: string, loader: RootLoader) {
  const router = createMemoryRouter(createRoutes(loader), {
    initialEntries: [path],
    future: routerFuture,
  });
  return render(<RouterProvider router={router} future={{ v7_startTransition: true }} />);
}

const withAllStops: RootLoader = async () => rootData(content);

describe('Layout header', () => {
  it('shows the logo, region tabs from content, Scenes link and Passport link', async () => {
    renderAt('/map', withAllStops);
    const header = await screen.findByRole('banner');

    expect(within(header).getByRole('link', { name: 'LAKBAY RIZAL' })).toHaveAttribute('href', '/');
    const regions = within(header).getByRole('navigation', { name: 'Regions' });
    // In Story mode with no completed stops, only Philippines is unlocked
    expect(within(regions).getAllByRole('link')).toHaveLength(1);
    expect(within(header).getByRole('link', { name: 'Scenes' })).toHaveAttribute('href', '/scenes');
    expect(within(header).getByRole('link', { name: 'Passport · 0/25' })).toHaveAttribute(
      'href',
      '/passport',
    );
  });

  it('counts only the stops this build may show', async () => {
    renderAt('/map', async () => rootData(content, []));
    const header = await screen.findByRole('banner');
    expect(within(header).getByRole('link', { name: 'Passport · 0/0' })).toBeInTheDocument();
  });

  it('shows a 404 page inside the shell for unknown URLs', async () => {
    renderAt('/some/unknown/page', withAllStops);
    expect(await screen.findByRole('banner')).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { name: 'Page not found' })).toBeVisible();
    expect(within(main).getByRole('link', { name: 'Go to the map' })).toHaveAttribute(
      'href',
      '/map',
    );
  });

  it('the top bar has a Settings gear and no language switch; Credits is in Settings', async () => {
    renderAt('/some/unknown/page', withAllStops);
    const header = await screen.findByRole('banner');
    expect(within(header).getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/settings',
    );
    expect(within(header).queryByRole('group', { name: 'Language' })).toBeNull();
    expect(screen.queryByRole('contentinfo')).toBeNull();
  });

  it('shows a friendly retry message when content cannot load', async () => {
    renderAt('/map', async () => {
      throw new Error('offline');
    });
    const alert = await screen.findByRole('alert');
    expect(
      within(alert).getByRole('heading', { name: 'The journey could not load' }),
    ).toBeVisible();
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeVisible();
  });
});
