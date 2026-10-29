// Is the portfolio switched on? Only in `pnpm demo` today (its committed env
// sets VITE_CLASSLAB_DEMO=1), where the fake server answers every portfolio
// route. Production stays dark until the real server ships (SPEC §10.5 PR-6),
// so a production build never shows a portfolio screen, chip or button.
export const portfolioEnabled = (): boolean => import.meta.env.VITE_CLASSLAB_DEMO === "1";
