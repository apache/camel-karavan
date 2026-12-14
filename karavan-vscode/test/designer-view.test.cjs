/*
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const {test} = require("node:test");
const ts = require("typescript");

function loadDesignerView(mocks) {
    const fullPath = path.join(__dirname, "..", "src", "designerView.ts");
    const loaded = new Module(fullPath, module);
    loaded.filename = fullPath;
    loaded.paths = module.paths;
    loaded.require = request => request in mocks ? mocks[request] : require(request);
    const code = ts.transpileModule(readFileSync(fullPath, "utf8"), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            esModuleInterop: true,
        },
    }).outputText;
    loaded._compile(code, fullPath);
    return loaded.exports;
}

test("createIntegration explains that a workspace is required instead of opening a stuck designer", () => {
    const messages = [];
    const prompts = [];
    const vscode = {
        commands: {},
        window: {
            showInformationMessage: message => messages.push(message),
            showInputBox: options => {
                prompts.push(options);
                return Promise.resolve(undefined);
            },
            showQuickPick: () => undefined,
        },
    };
    const utils = {getRoot: () => undefined};
    const {DesignerView} = loadDesignerView({
        vscode,
        "./utils": utils,
        "./webviewContent": {},
        "@karavan-core/api/CamelDefinitionYaml": {},
        "@karavan-core/model/IntegrationDefinition": {},
        "@karavan-core/model/CamelDefinition": {},
    });

    new DesignerView({}).createIntegration("plain");

    assert.deepEqual(messages, ["Open a folder or workspace before creating a Camel integration."]);
    assert.deepEqual(prompts, []);
});

test("createIntegration uses the workspace opened after the extension was activated", () => {
    const prompts = [];
    const workspace = {root: undefined};
    const vscode = {
        commands: {},
        window: {
            showInformationMessage: () => assert.fail("an open workspace should not show a warning"),
            showInputBox: options => {
                prompts.push(options);
                return Promise.resolve(undefined);
            },
            showQuickPick: () => undefined,
        },
    };
    const {DesignerView} = loadDesignerView({
        vscode,
        "./utils": {getRoot: () => workspace.root},
        "./webviewContent": {},
        "@karavan-core/api/CamelDefinitionYaml": {},
        "@karavan-core/model/IntegrationDefinition": {},
        "@karavan-core/model/CamelDefinition": {},
    });
    const designer = new DesignerView({});
    workspace.root = "/tmp/camel-project";

    designer.createIntegration("plain");

    assert.equal(prompts.length, 1);
    assert.equal(prompts[0].title, "Create Integration");
});

test("createIntegration from the command palette saves under the active workspace root", async () => {
    const workspaceRoot = "/tmp/camel-project";
    const saved = [];
    const opened = [];
    const vscode = {
        commands: {executeCommand: () => {}},
        window: {
            showInformationMessage: message => assert.fail(message),
            showInputBox: () => Promise.resolve("demo"),
            showQuickPick: () => undefined,
        },
    };
    const utils = {
        getRoot: () => workspaceRoot,
        nameFromTitle: (_type, value) => value,
        fileNameFromName: (_type, name) => `${name}.camel.yaml`,
        save: (relativePath, yaml) => saved.push({relativePath, yaml}),
    };
    const {DesignerView} = loadDesignerView({
        vscode,
        "./utils": utils,
        "./webviewContent": {},
        "@karavan-core/api/CamelDefinitionYaml": {CamelDefinitionYaml: {integrationToYaml: () => "yaml"}},
        "@karavan-core/model/IntegrationDefinition": {Integration: {createNew: () => ({})}},
        "@karavan-core/model/CamelDefinition": {},
    });
    const designer = new DesignerView({});
    designer.openKaravanWebView = (...args) => opened.push(args);

    designer.createIntegration("plain");
    await new Promise(resolve => setImmediate(resolve));

    assert.deepEqual(saved, [{relativePath: "demo.camel.yaml", yaml: "yaml"}]);
    assert.equal(opened[0][2], path.join(workspaceRoot, "demo.camel.yaml"));
});
