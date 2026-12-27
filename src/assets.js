// Website builds use URLs relative to the page, including under a project path.
// The single-file edition provides the same assets in inert script elements.
export function assetURL(name) {
  const embedded = document.getElementById('embedded-' + name);
  return embedded ? embedded.textContent : './' + name;
}
