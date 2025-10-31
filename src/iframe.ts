import { spawn } from "child_process";
import vscode from "vscode"
import { config } from "./config"
import net from 'net'

function __getWorkspaceRootPath(): string {
    const workspaceFolders = vscode.workspace.workspaceFolders;

    if (workspaceFolders && workspaceFolders.length > 0) {
        return workspaceFolders[0].uri.fsPath;
    }

    else {
        throw Error("Cannot find workspace root path")
    }
}

async function __getInterpreterPath(workspaceRootPath: string): Promise<string> {
    const interpreterPath = await vscode.commands.executeCommand<string>(
            'python.interpreterPath',
            { workspaceFolder: workspaceRootPath } 
    );

    if (!interpreterPath) {
        throw Error("No python found on path")
    }

    return interpreterPath
}

export async function __getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    // fyi: setting port to 0 finds an available port.
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (typeof address === 'object' && address) {
        const port = address.port;
        server.close(err => {
          if (err) reject(err);
          else resolve(port);
        });
      } else {
        reject(new Error('Could not determine free port'));
      }
    });
    server.on('error', reject);
  });
}

export function getIframeHtml(url: string): string {
  return `
    <!DOCTYPE html>
    <html lang="en">
        <head>
            <style>
                html, body {
                height: 100%;
                margin: 0;
                padding: 0;
                overflow: hidden;
                }
                iframe {
                width: 100%;
                height: 100%;
                border: 0;
                }
            </style>
        </head>
        <body>
            <iframe src="${url}"></iframe>
        </body>
    </html>
  `;
}

export async function runIframeServer() {
    const availableWebPort = await __getFreePort()
    const workspaceRootPath = __getWorkspaceRootPath()   
    const pythonPath = await __getInterpreterPath(workspaceRootPath)

    const args = ['-m', 'mkdocs', 'serve', '-a', `localhost:${availableWebPort}`];

    const child = spawn(pythonPath, args, {
        cwd: workspaceRootPath,
        shell: false
    });

    child.stdout.on('data', (data) => {
        console.log(`[${config.APPLICATION_NAME}]: ${data}`);
    });

    child.stderr.on('data', (data) => {
        vscode.window.showWarningMessage(`[${config.APPLICATION_NAME}]: ${data}`);
    });

    child.on('error', (err) => {
        vscode.window.showErrorMessage(`[${config.APPLICATION_NAME}]: Failed to start MkDocs command. Is MkDocs installed? Error: ${err.message}`);
    });

    return {availableWebPort, child}
}