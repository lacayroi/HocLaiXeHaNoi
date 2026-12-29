// Tìm Chrome/Edge trên Windows, macOS, Linux; có thể ép bằng biến CHROME. ANGLE: d3d11 (Windows), gl-egl (Linux)
import { existsSync } from 'node:fs';
const P = process.env, L = [P.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ...[P.ProgramFiles, P['ProgramFiles(x86)'], P.LOCALAPPDATA].filter(Boolean).flatMap((d) => [d + '/Google/Chrome/Application/chrome.exe', d + '/Microsoft/Edge/Application/msedge.exe'])];
export const executablePath = L.find((f) => f && existsSync(f)); if (!executablePath) throw new Error('Không tìm thấy Chrome hoặc Edge: đặt biến CHROME trỏ tới file chạy');
export const angle = P.ANGLE || { win32: 'd3d11', darwin: 'metal' }[process.platform] || 'gl-egl';
