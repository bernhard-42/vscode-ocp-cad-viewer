/*
   Copyright 2025 Bernhard Walter
  
   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at
  
      http://www.apache.org/licenses/LICENSE-2.0
  
   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/

import * as vscode from "vscode";
import * as output from "./output";
import * as path from "path";
import * as fs from "fs";
import * as os from "os";
import * as net from "net";
import { PythonExtension } from "@vscode/python-extension";

import { OCPCADController } from "./controller";
import { OCPCADViewer } from "./viewer";
import {
    createLibraryManager,
    installLib,
    Library,
    LibraryManagerProvider
} from "./libraryManager";
import { createStatusManager } from "./statusManager";
import { download } from "./examples";
import {
    getCurrentFolder,
    jupyterExtensionInstalled,
    isPortInUse,
    isPythonFile,
    getPythonPath,
    getPythonEnv,
    closeOcpCadViewerTab,
    editorColumns,
    getEditorColumn,
    getViewColumn,
    getViewerColumn,
    focusGroup
} from "./utils";
import { version } from "./version";
import * as semver from "semver";
import { createDemoFile } from "./demo";

import { updateState, getConnctionFile, getConfigFile, removeOldLockfile } from "./state";
import { getAutomationShellConfig } from "./system/shell";

function check_upgrade(libraryManager: LibraryManagerProvider) {
    const ocp_vscode_lib = libraryManager.installed["ocp_vscode"];

    if (ocp_vscode_lib) {
        // major.minor is the contract, the patch level is each side's own -
        // a Python-only fix must not demand an extension release, nor the
        // other way round. `semver.diff` is null for equal versions and
        // "patch"/"prepatch" when only the patch level differs.
        const diff = semver.diff(ocp_vscode_lib[0], version);
        if (diff === null || diff === "patch" || diff === "prepatch") {
            output.info(
                `extension.check_upgrade: ocp_vscode library version ${ocp_vscode_lib[0]} is compatible with extension version ${version} (major.minor match)`
            );
        } else if (semver.gt(ocp_vscode_lib[0], version)) {
            vscode.window.showErrorMessage(
                `ocp_vscode library version ${ocp_vscode_lib[0]} is newer than extension version ${version} ` +
                    `- update your OCP CAD Viewer extension`
            );
        } else {
            vscode.window
                .showInformationMessage(
                    `ocp_vscode library version ${ocp_vscode_lib[0]} is older than extension version ${version} ` +
                        `- update your ocp_vscode library in the Library Manager`,
                    "Cancel",
                    "Install"
                )
                .then(async (selection) => {
                    if (selection === "Install") {
                        await installLib(libraryManager, "ocp_vscode");
                    }
                });
        }
    } else {
        output.info(`extension.check_upgrade: ocp_vscode library not installed`);
    }
}

/**
 * Log the Python extensions and the setting that decides which of them manages
 * the interpreter selection, so that a copy of the log answers the first
 * questions about a wrong interpreter.
 */
function log_python_extensions() {
    const python = vscode.extensions.getExtension("ms-python.python");
    const envs = vscode.extensions.getExtension("ms-python.vscode-python-envs");
    const pythonState =
        python !== undefined ? `version ${python.packageJSON.version}` : "not found";
    const envsState =
        envs !== undefined
            ? `enabled, version ${envs.packageJSON.version}`
            : "not installed or disabled";
    const config = vscode.workspace.getConfiguration("python");
    const setting = config.inspect<boolean>("useEnvironmentsExtension");
    output.info(
        `extension.log_python_extensions: Python extension ${pythonState}; ` +
            `Python Environments extension ${envsState}; ` +
            `python.useEnvironmentsExtension = ${config.get<boolean>("useEnvironmentsExtension")} ` +
            `(default ${setting?.defaultValue}, user ${setting?.globalValue}, ` +
            `workspace ${setting?.workspaceValue}, folder ${setting?.workspaceFolderValue})`
    );
}

const IGNORE_PYTHON_ENVS_WARNING = "ocpCadViewer.ignorePythonEnvsActivationWarning";

/**
 * Warn when a Python Environments older than 1.34.0 activates terminals by command.
 *
 * With that setting - its default - the "OCP backend" terminal reports
 * KeyboardInterrupt or "Aborted" and the Quickstart buttons "Operation cancelled
 * by user", without anything having been cancelled; "shellStartup" avoids it
 * (issue #241). OCP creates the backend and install terminals with hideFromUser,
 * which Python Environments skips when they open, and from 1.34.0 on in every
 * case. Older versions still activate terminals that already exist when they
 * start, so they keep the warning. The Jupyter Console terminal isn't hidden, as
 * VS Code before 1.106 shows a hidden terminal in the panel, not the editor area.
 */
function check_python_envs_activation(context: vscode.ExtensionContext) {
    const pythonEnvs = vscode.extensions.getExtension("ms-python.vscode-python-envs");
    if (pythonEnvs === undefined) {
        return;
    }
    const activation = vscode.workspace
        .getConfiguration("python-envs.terminal")
        .get<string>("autoActivationType");
    const version = pythonEnvs.packageJSON?.version;
    output.info(
        "extension.check_python_envs_activation: " +
            `Python Environments ${version}, autoActivationType = ${activation}`
    );
    // An unreadable version keeps the warning.
    const parsed = semver.coerce(version);
    if (parsed !== null && semver.gte(parsed, "1.34.0")) {
        return;
    }
    if (activation !== "command" || context.globalState.get(IGNORE_PYTHON_ENVS_WARNING) === true) {
        return;
    }
    const openSetting = "Open Setting";
    const troubleshooting = "Troubleshooting";
    const dontShow = "Don't show again";
    vscode.window
        .showWarningMessage(
            "OCP CAD Viewer: the Python Environments extension activates terminals by command " +
                "(python-envs.terminal.autoActivationType). This can abort the viewer's backend and " +
                "the Quickstart installs. To avoid it, update Python Environments to 1.34 or " +
                "later, or set autoActivationType to 'shellStartup'.",
            openSetting,
            troubleshooting,
            dontShow
        )
        .then(async (selection) => {
            if (selection === openSetting) {
                await vscode.commands.executeCommand(
                    "workbench.action.openSettings",
                    "python-envs.terminal.autoActivationType"
                );
            } else if (selection === troubleshooting) {
                await vscode.env.openExternal(
                    vscode.Uri.parse(
                        "https://bernhard-42.github.io/ocp_viewer_docs/viewers/ocp_vscode/troubleshooting/"
                    )
                );
            } else if (selection === dontShow) {
                await context.globalState.update(IGNORE_PYTHON_ENVS_WARNING, true);
            }
        });
}

var viewerStarting = false;
var jupyterOpen = false;

function shouldAutostart(document: vscode.TextDocument) {
    const autostart = vscode.workspace.getConfiguration("OcpCadViewer.advanced")["autostart"];

    if (!autostart) {
        output.debug("extension.shouldAutostart: Autostart turned off");
        return false;
    }

    if (document.languageId === "python") {
        const autostartTriggers =
            vscode.workspace.getConfiguration("OcpCadViewer.advanced")["autostartTriggers"];
        for (var trigger of autostartTriggers) {
            if (document.getText().includes(trigger)) {
                output.debug(
                    `extension.shouldAutostart: Python file ${document.fileName} is valid for autostart`
                );
                return true;
            }
        }
    }
    output.debug(
        `extension.shouldAutostart: Python file ${document.fileName} is not valid for autostart`
    );
    return false;
}

function statusBarMessage(port: number, isDebug: boolean) {
    if (port !== 0) {
        return isDebug ? `OCP: ${port}·DEBUG` : `OCP: ${port}`;
    }
    return "";
}

async function openViewer(document: vscode.TextDocument, column: number = 1) {
    if (viewerStarting) {
        output.debug("extension.openViewer: Viewer is already starting");
        return;
    } else {
        viewerStarting = true;

        // ensure to reset stale flag
        setTimeout(() => {
            if (viewerStarting) {
                output.debug("Unsetting stale viewerStarting");
                viewerStarting = false;
            }
        }, 5000);

        output.debug(`extension.openViewer: Opening viewer for ${document.fileName}`);

        await vscode.commands.executeCommand("ocpCadViewer.ocpCadViewer", document, column);
    }
}

async function conditionallyOpenViewer(document: vscode.TextDocument) {
    output.debug(
        `extension.conditionallyOpenViewer: Conditionally open viewer for ${document.fileName}`
    );
    if (shouldAutostart(document)) {
        const column = getEditorColumn(document);
        await openViewer(document, column);
    }
}

export async function activate(context: vscode.ExtensionContext) {
    output.open();
    let controller: OCPCADController;
    let isWatching = false;
    let port = 0;
    let lastPythonPath = "";
    let resolveActivation: () => void;
    const activationReady = new Promise<void>((resolve) => {
        resolveActivation = resolve;
    });

    // For migrations
    removeOldLockfile();

    log_python_extensions();

    // Not awaited: a warning must not hold up activation.
    check_python_envs_activation(context);

    output.debug("extension.activate: OCP CAD Viewer");

    let statusManager = createStatusManager();
    let libraryManager = createLibraryManager(statusManager);

    //	Statusbar

    const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 10);

    const default_watch =
        vscode.workspace.getConfiguration("OcpCadViewer.advanced")["watchByDefault"];
    if (default_watch) {
        isWatching = true;
        statusBarItem.text = statusBarMessage(port, true);
        statusBarItem.tooltip = "OCP CAD Viewer: Visual watch on";
    } else {
        isWatching = false;
        statusBarItem.text = statusBarMessage(port, false);
        statusBarItem.tooltip = "OCP CAD Viewer: Visual watch off";
    }
    statusBarItem.command = "ocpCadViewer.toggleWatch";
    context.subscriptions.push(statusBarItem);
    // Status bar will be shown when viewer starts

    const extension = vscode.extensions.getExtension("ms-python.python")!;
    await extension.activate();
    const pythonApi: PythonExtension = await PythonExtension.api();
    await pythonApi.environments.refreshEnvironments();

    await statusManager.refresh("");
    var python = await getPythonPath();
    var pythonEnv = await getPythonEnv();
    output.info(`extension.activate: Using python environment ${pythonEnv} and Python ${python}`);

    await libraryManager.refresh(python);
    lastPythonPath = python;

    if (vscode.window.visibleTextEditors.length > 0) {
        for (var editor of vscode.window.visibleTextEditors) {
            output.debug(`extension.activate: Found open file ${editor.document.fileName}`);
            var started = false;
            const auto = shouldAutostart(editor.document);
            if (auto) {
                openViewer(editor.document, editor.viewColumn);
                started = true;
                break;
            }
            if (!started) {
                output.debug(
                    "extension.activate: Viewer not opened, since open Python file doesn't have the autostart trigger statements."
                );
            }
        }
    } else {
        output.debug("extension.activate: No open document visible.");
    }

    // Events

    vscode.workspace.onDidSaveTextDocument(async (document: vscode.TextDocument) => {
        output.debug(`extension.onDidSaveTextDocument: ${document.fileName}`);
        if (!controller || !controller.isStarted()) {
            conditionallyOpenViewer(document);
        }
    });

    vscode.workspace.onDidOpenTextDocument(async (document: vscode.TextDocument) => {
        output.debug(`extension.onDidOpenTextDocument ${document.fileName}`);

        if (document.uri.scheme === "vscode-interactive-input") {
            if (jupyterOpen) {
                return;
            }
            jupyterOpen = true;
            const viewerColumn = getViewerColumn();
            const jupyterColumn = getViewColumn(
                document.fileName.replace(path.sep + "InteractiveInput", "Interactive")
            );
            if (viewerColumn === 0) return;

            focusGroup(jupyterColumn);
            for (var c = 0; c < Math.abs(viewerColumn - jupyterColumn); c++) {
                await vscode.commands.executeCommand(
                    viewerColumn < jupyterColumn
                        ? "workbench.action.moveEditorToLeftGroup"
                        : "workbench.action.moveEditorToRightGroup"
                );
            }

            await vscode.commands.executeCommand("workbench.action.moveEditorToBelowGroup");

            const autohide =
                vscode.workspace.getConfiguration("OcpCadViewer.advanced")["autohideTerminal"];
            if (autohide) {
                vscode.commands.executeCommand("workbench.action.closePanel");
            }
            jupyterOpen = false;
        } else if (
            document.uri.scheme === "output" &&
            document.uri.path.endsWith("OCP CAD Viewer Log")
        ) {
            output.set_open(true);
        } else if (
            document.uri.scheme === "file" &&
            document.uri.path.endsWith("OCP CAD Viewer Log")
        ) {
            if (!controller || !controller.isStarted()) {
                conditionallyOpenViewer(document);
            }
        }
    });

    vscode.workspace.onDidCloseTextDocument(async (e: vscode.TextDocument) => {
        if (e.uri.scheme === "vscode-interactive-input") {
            if (controller?.port) {
                // remove the connection_file from the state
                await updateState(controller.port, false);
            }
        } else if (e.uri.scheme === "output" && e.uri.path.endsWith("OCP CAD Viewer Log")) {
            output.set_open(false);
        }
    });

    // One handler for every event that can mean a new interpreter. The events'
    // own values are not used: getExecutionDetails() returns the Python
    // extension's stored path, which is stale when the Python Environments
    // extension manages the selection. Both extensions report one change, so
    // the events are handled one after the other and the second one finds
    // lastPythonPath already updated.
    let pendingInterpreterChange: Promise<void> = Promise.resolve();
    const onInterpreterChange = (source: string) => {
        pendingInterpreterChange = pendingInterpreterChange
            .then(async () => {
                const pythonPath = await getPythonPath();
                output.debug(`extension.onInterpreterChange (${source}): Python = ${pythonPath}`);
                if (pythonPath === lastPythonPath) {
                    return;
                }
                lastPythonPath = pythonPath;
                await libraryManager.refresh(pythonPath);
                controller?.dispose();
                OCPCADViewer.currentPanel?.dispose();
                statusBarItem.hide();
            })
            .catch((error) => {
                output.error(`extension.onInterpreterChange (${source}): ${error}`);
            });
    };

    vscode.workspace.onDidChangeConfiguration(async (event: any) => {
        let affected = event.affectsConfiguration("python.defaultInterpreterPath");
        if (affected) {
            onInterpreterChange("python.defaultInterpreterPath");
        }
        // A changed viewer setting reaches an open viewer now, not only when
        // the viewer is reopened.
        if (
            controller?.isStarted() &&
            (event.affectsConfiguration("OcpCadViewer.view") ||
                event.affectsConfiguration("OcpCadViewer.render"))
        ) {
            await controller.pushSettings();
        }
    });

    vscode.window.onDidChangeActiveTextEditor(async (editor) => {
        output.debug(`extension.onDidChangeActiveTextEditor: ${editor?.document.fileName}`);
        if (isPythonFile(editor)) {
            if (!controller || !controller.isStarted()) {
                conditionallyOpenViewer(editor!.document);
            }
        }
        // Show status bar if viewer is running
        if (controller?.isStarted()) {
            statusBarItem.show();
        }
    });

    vscode.window.onDidChangeTextEditorSelection(() => {
        if (controller?.isStarted()) {
            statusBarItem.show();
        }
    });

    vscode.window.onDidChangeTextEditorVisibleRanges(() => {
        if (controller?.isStarted()) {
            statusBarItem.show();
        }
    });

    //	Commands

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.toggleWatch", () => {
            if (isWatching) {
                isWatching = false;
                statusBarItem.text = statusBarMessage(port, false);
                statusBarItem.tooltip = "OCP CAD Viewer: Visual debug off";
            } else {
                isWatching = true;
                statusBarItem.text = statusBarMessage(port, true);
                statusBarItem.tooltip = "OCP CAD Viewer: Visual debug on";
            }
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand(
            "ocpCadViewer.ocpCadViewer",
            async (
                document: vscode.TextDocument | undefined,
                column: number = vscode.ViewColumn.One
            ) => {
                await activationReady;
                output.debug(
                    `ocpCadViewer.ocpCadViewer: file=${document?.fileName}, column=${column}`
                );
                if (controller?.isStarted()) {
                    output.debug("ocpCadViewer.ocpCadViewer: Viewer already running");
                    return;
                }
                output.debug("ocpCadViewer.ocpCadViewer: Setting viewerStarting");
                viewerStarting = true;

                function cleanup() {
                    viewerStarting = false;
                    output.debug("ocpCadViewer.ocpCadViewer: Unsetting viewerStarting");
                }

                output.debug(`ocpCadViewer.ocpCadViewer: Start viewer for ${document?.fileName}`);
                let preset_port = false;

                try {
                    port = parseInt(process.env.OCP_PORT || "0", 10);
                    if (port === 0) {
                        port =
                            vscode.workspace.getConfiguration("OcpCadViewer.advanced")[
                                "initialPort"
                            ];
                    } else {
                        preset_port = true;
                    }
                } catch (error) {
                    vscode.window.showErrorMessage(
                        `Error occurred while parsing the port: ${process.env.OCP_PORT}`
                    );
                    cleanup();
                    return;
                }

                var python = await getPythonPath(true);
                if (!libraryManager.installed.ocp_vscode) {
                    let reply =
                        (await vscode.window.showQuickPick(["yes", "no"], {
                            placeHolder: `OCP VS Code not found for "${python}". Select another Python interpreter?`
                        })) || "";
                    if (reply === "" || reply === "no") {
                        cleanup();
                        return;
                    } else {
                        await vscode.commands.executeCommand("python.setInterpreter");
                        python = await getPythonPath();
                        // Interpreter changed — refresh against the new one.
                        // (Outside this branch we trust the activate-time refresh.)
                        lastPythonPath = python;
                        await libraryManager.refresh(python);
                    }
                }

                await statusManager.refresh("");
                check_upgrade(libraryManager);

                if (preset_port) {
                    if (await isPortInUse(port)) {
                        vscode.window.showErrorMessage(
                            `ocpCadViewer.ocpCadViewer: OCP CAD Viewer could not start on port ${port}` +
                                "preconfigured in settings.json or env variable OCP_PORT"
                        );
                        cleanup();
                        return;
                    }
                    output.debug(`ocpCadViewer.ocpCadViewer: Using preset port ${port}`);
                } else {
                    while (port < 49152) {
                        if (await isPortInUse(port)) {
                            output.info(`ocpCadViewer.ocpCadViewer: Port ${port} already in use`);
                            port++;
                        } else {
                            output.debug(`ocpCadViewer.ocpCadViewer: Using detected port ${port}`);
                            break;
                        }
                    }
                }

                // Update status bar with final port
                if (isWatching) {
                    statusBarItem.text = statusBarMessage(port, true);
                } else {
                    statusBarItem.text = statusBarMessage(port, false);
                }
                statusBarItem.show();

                output.debug("ocpCadViewer.ocpCadViewer: Starting OCPCADController");

                // await closeOcpCadViewerTab();

                var newColumn = editorColumns();

                controller = new OCPCADController(context, port, statusManager, statusBarItem);
                context.subscriptions.push({ dispose: () => controller?.dispose() });

                await controller.start(newColumn < 9 ? newColumn + 1 : newColumn);

                if (controller.isStarted()) {
                    var folder: string = "";
                    if (document) {
                        var isWorkspace: boolean;
                        vscode.window.showTextDocument(document, column);
                        [folder, isWorkspace] = getCurrentFolder();
                        output.debug(
                            `ocpCadViewer.ocpCadViewer: OCPCADController started with port ${port} ` +
                                `and folders: ${folder}, ${path.dirname(document.fileName)}`
                        );
                        if (fs.existsSync(path.join(folder, ".ocp_vscode"))) {
                            vscode.window.showInformationMessage(
                                `Found .ocp_vscode in ${folder}. ` +
                                    `This file will be ignored and ${getConfigFile()} used instead!`
                            );
                        }
                    }
                    await updateState(port);
                    await statusManager.refresh(port.toString());

                    vscode.window.showInformationMessage(
                        `Using port ${port} and "show" should detect it automatically. ` +
                            `If not, call ocp_vscode's "set_port(${port})" in Python first`
                    );
                } else {
                    vscode.window.showErrorMessage(
                        `OCP CAD Viewer could not start on port ${port}`
                    );
                }
                cleanup();
            }
        )
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.installLibrary", async (library: Library) => {
            await installLib(libraryManager, library.label);
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.installVscodeSnippets", async () => {
            let snippets =
                vscode.workspace.getConfiguration("OcpCadViewer.snippets")["dotVscodeSnippets"];
            let libs = Object.keys(snippets);
            let lib = await vscode.window.showQuickPick(libs, {
                placeHolder: `Select the CAD library`
            });
            if (lib === undefined) {
                return;
            }

            let dotVscode;
            let curFolder = getCurrentFolder();
            if (curFolder[1]) {
                dotVscode = await vscode.window.showInputBox({
                    prompt: "Location of the .vscode folder",
                    value: `${curFolder[0]}/.vscode`
                });
            } else {
                return;
            }
            if (dotVscode === undefined) {
                return;
            }

            let prefix = await vscode.window.showInputBox({
                prompt: `Do you use a import alias (import ${lib} as xy)? Just press return if not.`,
                placeHolder: `xy`
            });
            if (prefix === undefined) {
                return;
            }
            if (prefix !== "" && prefix[prefix.length - 1] !== ".") {
                prefix = prefix + ".";
            }

            let filename = path.join(dotVscode, `${lib}.code-snippets`);
            if (!fs.existsSync(dotVscode)) {
                fs.mkdirSync(dotVscode, { recursive: true });
            }

            let snippetCode = JSON.stringify(snippets[lib], null, 2);
            snippetCode = snippetCode.replace(/\{prefix\}/g, prefix);
            fs.writeFileSync(filename, snippetCode);
            vscode.window.showInformationMessage(`Installed snippets for ${lib} into ${dotVscode}`);
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand(
            "ocpCadViewer.downloadExamples",
            async (library: Library) => {
                let root = getCurrentFolder()[0];
                if (root === "") {
                    vscode.window.showInformationMessage("First open a file in your project");
                    return;
                }
                const input = await vscode.window.showInputBox({
                    prompt: "Select target folder",
                    value: root
                });
                if (input === undefined) {
                    return;
                }
                await download(library.getParent(), input);
            }
        )
    );

    context.subscriptions.push(
        vscode.commands.registerCommand(
            "ocpCadViewer.installJupyterExtension",
            async (library: Library) => {
                let reply =
                    (await vscode.window.showQuickPick(["yes", "no"], {
                        placeHolder: `Install the VS Code extension "ms-toolsai.jupyter"?`
                    })) || "";
                if (reply === "" || reply === "no") {
                    return;
                }

                vscode.window.showInformationMessage(
                    "Installing VS Code extension 'ms-toolsai.jupyter' ..."
                );

                await vscode.commands.executeCommand(
                    "workbench.extensions.installExtension",
                    "ms-toolsai.jupyter"
                );

                vscode.window.showInformationMessage(
                    "VS Code extension 'ms-toolsai.jupyter' installed"
                );
                statusManager.hasJupyterExtension = true;
                statusManager.refresh(statusManager.port);
            }
        )
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.installPythonModule", async () => {
            await installLib(libraryManager, "ocp_vscode");
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.pasteSnippet", (library: Library) => {
            libraryManager.pasteImport(library.label);
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.refreshLibraries", () =>
            libraryManager.refresh()
        )
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.preferences", () =>
            vscode.commands.executeCommand("workbench.action.openSettings", "OCP CAD Viewer")
        )
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.output", () => output.toggle())
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.refreshStatus", () =>
            statusManager.refresh("")
        )
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.openViewer", async () => {
            await vscode.commands.executeCommand("ocpCadViewer.ocpCadViewer");
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.openConsole", async () => {
            output.debug("Trying to open Jupyter console");

            const connectionFile = await getConnctionFile(port);

            output.debug(`connectionFile: ${connectionFile}`);
            if (connectionFile) {
                if (fs.existsSync(connectionFile)) {
                    let iopubPort = JSON.parse(fs.readFileSync(connectionFile).toString())[
                        "iopub_port"
                    ];
                    output.debug(`iopubPort: ${iopubPort}`);
                    net.createConnection(iopubPort, "localhost")
                        .on("connect", () => {
                            const shellConfig = getAutomationShellConfig();
                            let terminal = vscode.window.createTerminal({
                                name: "Jupyter Console",
                                location: vscode.TerminalLocation.Editor,
                                ...shellConfig
                            });
                            terminal.show();
                            const delay =
                                vscode.workspace.getConfiguration("OcpCadViewer.advanced")[
                                    "terminalDelay"
                                ];
                            setTimeout(async () => {
                                var python = await getPythonPath(true);
                                const shellCommandPrefix =
                                    vscode.workspace.getConfiguration("OcpCadViewer.advanced")[
                                        "shellCommandPrefix"
                                    ];
                                terminal.sendText(
                                    `${shellCommandPrefix}"${python}" -m jupyter console --existing ${connectionFile}`
                                );
                                output.debug(
                                    `${python} -m jupyter --existing ${connectionFile} started`
                                );
                            }, delay);
                        })
                        .on("error", function (e) {
                            vscode.window.showErrorMessage(
                                `Kernel not running. Is the Interactive Window open and initialized?`
                            );
                        });
                } else {
                    vscode.window.showErrorMessage(`Connection file ${connectionFile} not found`);
                }
            } else {
                vscode.window.showErrorMessage(
                    `Connection file not found. Is the Interactive Window open and initialized?`
                );
            }
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("ocpCadViewer.quickstart", async (arg) => {
            const conf = vscode.workspace.getConfiguration("OcpCadViewer.advanced");
            let commands = conf["quickstartCommands"][arg];
            if (Object.keys(commands).includes("appleSilicon")) {
                vscode.window.showErrorMessage(
                    "Your Quickstart is outdated.\nPlease update them in your settings.json ('OcpCadViewer.advanced.quickstartCommands')"
                );
                return;
            }
            let requiredPythonVersion = "";
            await installLib(libraryManager, "", commands, requiredPythonVersion, async () => {
                if (!jupyterExtensionInstalled()) {
                    await vscode.commands.executeCommand("ocpCadViewer.installJupyterExtension");
                }
                let reply =
                    (await vscode.window.showQuickPick(["yes", "no"], {
                        placeHolder: `Create a demo file ocp_vscode_demo.py?`
                    })) || "";
                if (reply === "yes") {
                    createDemoFile(arg).then(async (b) => {
                        if (b) {
                            await new Promise((resolve) => setTimeout(resolve, 400));
                            await vscode.commands.executeCommand("ocpCadViewer.ocpCadViewer");
                        }
                    });
                }
            });
        })
    );

    vscode.debug.registerDebugAdapterTrackerFactory("*", {
        async createDebugAdapterTracker(session) {
            var expr = "";

            output.info("Debug session started");

            return {
                async onDidSendMessage(message) {
                    if (message.event === "stopped" && isWatching) {
                        // load the watch commands from the settings
                        expr =
                            vscode.workspace.getConfiguration("OcpCadViewer.advanced")[
                                "watchCommands"
                            ];

                        // get the current stack trace, line number and frame id
                        const trace = await session.customRequest("stackTrace", { threadId: 1 });
                        const frameId = trace.stackFrames[0].id;

                        // call the visual debug command
                        await session.customRequest("evaluate", {
                            expression: expr,
                            context: "repl",
                            frameId: frameId
                        });
                    } else if (message.event === "terminated") {
                        output.info("Debug session terminated");
                    }
                }
            };
        }
    });

    //	Register Web view

    vscode.window.registerWebviewPanelSerializer(OCPCADViewer.viewType, {
        async deserializeWebviewPanel(webviewPanel: vscode.WebviewPanel, state: any) {
            OCPCADViewer.revive(webviewPanel, context.extensionUri);
        }
    });

    extension.exports.settings.onDidChangeExecutionDetails(() => {
        onInterpreterChange("Python extension");
    });

    // When the Python Environments extension manages the selection, it reports
    // a change itself; whether onDidChangeExecutionDetails fires then is not
    // known.
    const envsExtension = vscode.extensions.getExtension("ms-python.vscode-python-envs");
    if (envsExtension !== undefined) {
        envsExtension.activate().then(
            (envsApi: any) => {
                if (typeof envsApi?.onDidChangeEnvironment === "function") {
                    envsApi.onDidChangeEnvironment(() => {
                        onInterpreterChange("Python Environments extension");
                    });
                }
            },
            (error: any) => {
                output.error(`extension.activate: Python Environments extension: ${error}`);
            }
        );
    }

    resolveActivation!();
}

export async function deactivate() {
    output.debug("OCP CAD Viewer extension deactivated");
    await OCPCADViewer.controller?.dispose();
    await OCPCADViewer.currentPanel?.dispose();
}
