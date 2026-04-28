import { spawn } from "node:child_process";

console.log("Generating Claude OAuth token (opens a browser)...\n");

const child = spawn("claude", ["setup-token"], { stdio: "inherit" });

child.on("exit", (code) => {
  if (code !== 0) {
    console.error("\nsetup-token failed. Is the Claude CLI installed and on PATH?");
    process.exit(1);
  }
  console.log(
    "\n✓ Token generated above.\n" +
      "Paste it at /settings:\n" +
      "  Local:      http://localhost:3000/settings\n" +
      "  Production: https://<your-app>.onrender.com/settings",
  );
});
