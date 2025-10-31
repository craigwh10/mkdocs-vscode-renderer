import * as vscode from 'vscode';
import { runIframeServer, getIframeHtml } from './iframe'

enum WebViewEnum {
	README = "README"
}

export function activate(context: vscode.ExtensionContext) {
	const disposable = vscode.commands.registerCommand('mkdocs-renderer.helloWorld', () => {
		vscode.window.showInformationMessage('Should be showing web view!');

		const documentationPanel = vscode.window.createWebviewPanel(
			WebViewEnum.README,
			"Documentation",
			{
				preserveFocus: false,
				viewColumn: vscode.ViewColumn.Beside,
			}
		)

		runIframeServer().then(async ({availableWebPort, child}) => {
			// TODO: Replace with a long poll on content arriving - takes ~ 0.05 for small files but need to assess
			await new Promise(resolve => setTimeout(() => resolve(null), 1000));
			console.log(`loading iframe on http://localhost:${availableWebPort}`)
			documentationPanel.webview.html = getIframeHtml(`http://localhost:${availableWebPort}`);
			documentationPanel.webview.options = {
				enableScripts: true,
				enableForms: true
			}
			documentationPanel.onDidDispose(() => {
				child.kill()
				console.log(`killed service on port ${availableWebPort}`)
			})
		})
	});

	context.subscriptions.push(disposable);
}

export function deactivate() {}
