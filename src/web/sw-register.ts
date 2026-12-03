// Registers the service worker (offline use); a browser without one, or a failed registration, leaves the app as it is.
export function registerSw(nav: { serviceWorker?: Pick<ServiceWorkerContainer, "register"> } = navigator): void {
  nav.serviceWorker?.register("/sw.js", { scope: "/" }).catch(() => {});
}
