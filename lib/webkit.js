// A page in this Mac's own browser engine, out of sight, for as long as it is needed. Every Mac can do this with nothing installed:
//   osascript -l JavaScript webkit.js ADDRESS WIDTH HEIGHT SECONDS

ObjC.import('Cocoa');
ObjC.import('WebKit');

// eslint-disable-next-line no-unused-vars
function run([address, width, height, seconds]) {
  $.NSApplication.sharedApplication.setActivationPolicy($.NSApplicationActivationPolicyProhibited);          // no icon in the Dock
  const size = $.NSMakeRect(0, 0, Number(width), Number(height)), how = $.WKWebViewConfiguration.alloc.init;
  how.websiteDataStore = $.WKWebsiteDataStore.nonPersistentDataStore;                                      // it remembers nothing
  const page = $.WKWebView.alloc.initWithFrameConfiguration(size, how), win = $.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer(size, 0, $.NSBackingStoreBuffered, false);
  // A window that nobody can see is slowed down until next to nothing happens in it, unless it is told not to look whether it can be seen
  const look = $.NSSelectorFromString('_setWindowOcclusionDetectionEnabled:');
  if (page.respondsToSelector(look)) page.performSelectorWithObject(look, $());
  win.contentView = page;
  win.setFrameOrigin($.NSMakePoint(-9000, -9000));
  win.orderBack(null);
  page.loadRequest($.NSURLRequest.requestWithURL($.NSURL.URLWithString(address)));
  for (const end = Date.now() + Number(seconds) * 1000; Date.now() < end; ) $.NSRunLoop.currentRunLoop.runModeBeforeDate($.NSDefaultRunLoopMode, $.NSDate.dateWithTimeIntervalSinceNow(0.1));
}
