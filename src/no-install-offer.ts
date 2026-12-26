// With a manifest Chrome on Android offers to install a page by itself. The site never asks for anything unasked.
window.addEventListener("beforeinstallprompt", (event) => event.preventDefault());
