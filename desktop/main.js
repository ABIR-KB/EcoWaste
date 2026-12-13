const { app, BrowserWindow, Menu, shell } = require("electron");

const APP_URL = process.env.APP_URL || "http://localhost:3000";
const OFFICER_URL = `${APP_URL}/officer/dashboard`;

function createMenu(win) {
  const template = [
    {
      label: "View",
      submenu: [
        {
          label: "Dashboard",
          accelerator: "CmdOrCtrl+1",
          click: () => win.loadURL(`${APP_URL}/officer/dashboard`),
        },
        {
          label: "Users",
          accelerator: "CmdOrCtrl+2",
          click: () => win.loadURL(`${APP_URL}/officer/users`),
        },
        {
          label: "Lots",
          accelerator: "CmdOrCtrl+3",
          click: () => win.loadURL(`${APP_URL}/officer/lots`),
        },
        { type: "separator" },
        {
          label: "Reload",
          accelerator: "CmdOrCtrl+R",
          click: () => win.reload(),
        },
        {
          label: "Force Reload",
          accelerator: "CmdOrCtrl+Shift+R",
          click: () => win.webContents.reloadIgnoringCache(),
        },
        { type: "separator" },
        {
          label: "Toggle Developer Tools",
          accelerator: "CmdOrCtrl+Shift+I",
          click: () => win.webContents.toggleDevTools(),
        },
      ],
    },
    {
      label: "Window",
      submenu: [
        { role: "minimize" },
        { role: "zoom" },
        { type: "separator" },
        { role: "close" },
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "Open in Browser",
          click: () => shell.openExternal(OFFICER_URL),
        },
        {
          label: "API Health Check",
          click: () => shell.openExternal(`${APP_URL}/api/health`),
        },
      ],
    },
  ];

  // macOS: add a standard app menu as the first item
  if (process.platform === "darwin") {
    template.unshift({
      label: app.name,
      submenu: [
        { role: "about" },
        { type: "separator" },
        { role: "services" },
        { type: "separator" },
        { role: "hide" },
        { role: "hideOthers" },
        { role: "unhide" },
        { type: "separator" },
        { role: "quit" },
      ],
    });
  }

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 800,
    minHeight: 600,
    title: "EcoWaste Officer Console",
    webPreferences: {
      // The app is a thin shell over a local web server — no Node integration
      // needed in the renderer. Keep the default sandbox.
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  createMenu(win);

  // Keep the title bar set even when the loaded page sets its own <title>.
  win.on("page-title-updated", (event) => {
    event.preventDefault();
  });

  win.loadURL(OFFICER_URL).catch((err) => {
    // Server not reachable: show a friendly error page instead of a blank window.
    win.loadURL(
      `data:text/html,
      <html><head><meta charset="utf-8">
      <style>
        body{font-family:system-ui,sans-serif;display:flex;align-items:center;
             justify-content:center;height:100vh;margin:0;background:#fafaf9;color:#1c1917}
        .box{text-align:center;max-width:420px;padding:2rem}
        h1{font-size:1.25rem;font-weight:600;margin-bottom:.75rem}
        p{font-size:.875rem;color:#78716c;line-height:1.6}
        code{background:#f5f5f4;padding:.15em .4em;border-radius:.25rem;font-size:.8rem}
        button{margin-top:1.5rem;padding:.5rem 1.25rem;background:#16a34a;color:#fff;
               border:none;border-radius:.5rem;font-size:.875rem;cursor:pointer}
        button:hover{background:#15803d}
      </style></head>
      <body><div class="box">
        <h1>Cannot connect to EcoWaste</h1>
        <p>Make sure the Next.js server is running at<br>
           <code>${APP_URL}</code><br>then click Retry.</p>
        <button onclick="location.href='${OFFICER_URL}'">Retry</button>
      </div></body></html>`,
    );
    console.error("Failed to load officer URL:", err.message);
  });
}

app.whenReady().then(() => {
  createWindow();

  // macOS: re-create the window when the dock icon is clicked and no windows are open.
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  // On macOS it is conventional to keep the app running until the user quits
  // explicitly with Cmd+Q.
  if (process.platform !== "darwin") app.quit();
});
