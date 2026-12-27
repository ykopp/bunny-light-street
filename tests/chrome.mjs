import {chromium} from 'playwright-core';

// Keep the automation endpoint private to the test machine. On macOS the
// updater can outlive Chrome and hold its stdout/stderr streams open. Close
// only the log readers, and only after the actual browser process exits.
export async function openChrome({webgl=true}={}) {
  const browserServer=await chromium.launchServer({
    host:'127.0.0.1',channel:'chrome',
    args:webgl ? ['--enable-unsafe-swiftshader'] : [],
  });
  const chrome=browserServer.process();
  if (process.platform==='darwin') chrome.once('exit',()=>{
    chrome.stdout?.destroy();
    chrome.stderr?.destroy();
  });
  try {
    const browser=await chromium.connect(browserServer.wsEndpoint());
    return {browser,browserServer};
  } catch(error) {
    await browserServer.close();
    throw error;
  }
}
