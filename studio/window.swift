// The Mac app: starts the studio and shows its page in a window of its own, so it has its own Dock icon. Built by install.sh.
import Cocoa
import WebKit

let page = URL(string: "http://127.0.0.1:4977/")!

final class App: NSObject, NSApplicationDelegate, WKUIDelegate {
  let win = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1320, height: 880), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
  let web = WKWebView()
  var watch: NSKeyValueObservation?

  func applicationDidFinishLaunching(_ n: Notification) {
    menus()
    web.uiDelegate = self; win.contentView = web; win.title = "Faceless Studio"; win.minSize = NSSize(width: 480, height: 480)
    win.appearance = NSAppearance(named: .darkAqua); win.center(); win.setFrameAutosaveName("studio"); win.makeKeyAndOrderFront(nil)
    watch = web.observe(\.title) { [weak self] v, _ in if let t = v.title, !t.isEmpty { self?.win.title = t } }   // the page puts the progress of a render in its title
    NSApp.activate(ignoringOtherApps: true); start()
  }
  /** Resources/start.sh returns once the studio answers, or fails after ten seconds */
  func start() {
    let p = Process(); p.executableURL = Bundle.main.url(forResource: "start", withExtension: "sh")
    p.terminationHandler = { p in DispatchQueue.main.async {
      if p.terminationStatus == 0 { self.web.load(URLRequest(url: page)); return }
      let a = NSAlert(); a.messageText = "Faceless Studio could not start"; a.informativeText = "See studio.log in the studio folder."; a.runModal()
    } }
    do { try p.run() } catch { NSAlert(error: error).runModal() }
  }
  @objc func reload() { start() }
  /** opened again while running: the same window comes back, also when it was minimized */
  func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows v: Bool) -> Bool { win.makeKeyAndOrderFront(nil); return false }
  func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }
  /** the page saves what was typed when it is left; give that a moment. A render goes on without the window */
  func applicationShouldTerminate(_ s: NSApplication) -> NSApplication.TerminateReply {
    web.evaluateJavaScript("dispatchEvent(new Event('beforeunload'))", completionHandler: nil)
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { s.reply(toApplicationShouldTerminate: true) }
    return .terminateLater
  }
  func webView(_ w: WKWebView, runOpenPanelWith q: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping ([URL]?) -> Void) {
    let o = NSOpenPanel(); o.allowsMultipleSelection = q.allowsMultipleSelection
    o.beginSheetModal(for: win) { done($0 == .OK ? o.urls : nil) }
  }
  /** without these menus the copy, paste and undo keys do nothing */
  func menus() {
    let bar = NSMenu(); NSApp.mainMenu = bar
    func menu(_ title: String, _ items: [(String, Selector, String)]) { let i = NSMenuItem(), m = NSMenu(title: title); for (t, s, k) in items { m.addItem(withTitle: t, action: s, keyEquivalent: k) }; i.submenu = m; bar.addItem(i) }
    menu("Faceless Studio", [("Hide Faceless Studio", #selector(NSApplication.hide(_:)), "h"), ("Quit Faceless Studio", #selector(NSApplication.terminate(_:)), "q")])
    menu("Edit", [("Undo", Selector(("undo:")), "z"), ("Redo", Selector(("redo:")), "Z"), ("Cut", #selector(NSText.cut(_:)), "x"), ("Copy", #selector(NSText.copy(_:)), "c"), ("Paste", #selector(NSText.paste(_:)), "v"), ("Select All", #selector(NSText.selectAll(_:)), "a")])
    menu("Window", [("Reload", #selector(reload), "r"), ("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"), ("Close", #selector(NSWindow.performClose(_:)), "w")])
  }
}

let app = NSApplication.shared, delegate = App()
app.setActivationPolicy(.regular); app.delegate = delegate; app.run()
