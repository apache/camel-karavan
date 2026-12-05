/*
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements. See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License. You may obtain a copy of the License at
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
const React = require("react");

const webview = path.join(__dirname, "..", "webview", "karavan");

function loadTsx(fullPath, mocks) {
    const loaded = new Module(fullPath, module);
    loaded.filename = fullPath;
    loaded.paths = module.paths;
    loaded.require = request => {
        if (request in mocks) return mocks[request];
        if (request.startsWith("@karavan-core/")) return {};
        return require(request);
    };
    const code = ts.transpileModule(readFileSync(fullPath, "utf8"), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            jsx: ts.JsxEmit.React,
            esModuleInterop: true,
        },
    }).outputText;
    loaded._compile(code, fullPath);
    return loaded.exports;
}

function nodes(tree) {
    if (Array.isArray(tree)) return tree.flatMap(nodes);
    if (!React.isValidElement(tree)) return [];
    return [tree, ...nodes(tree.props.children)];
}

// Minimal hook harness: keeps state and re-runs effects whose dependencies changed.
function createHarness(component, props) {
    const slots = [];
    let cursor = 0;
    const pendingEffects = [];
    const hooks = {
        useState: initial => {
            const index = cursor++;
            if (!slots[index]) slots[index] = {value: typeof initial === "function" ? initial() : initial};
            const slot = slots[index];
            return [slot.value, next => {
                slot.value = typeof next === "function" ? next(slot.value) : next;
            }];
        },
        useRef: initial => {
            const index = cursor++;
            if (!slots[index]) slots[index] = {value: {current: initial}};
            return slots[index].value;
        },
        useEffect: (effect, deps) => {
            const index = cursor++;
            const slot = slots[index] ?? (slots[index] = {});
            const changed = !deps || !slot.deps || deps.some((dep, i) => !Object.is(dep, slot.deps[i]));
            slot.deps = deps;
            if (changed) pendingEffects.push(effect);
        },
    };
    const render = () => {
        // Run effects and re-render until the component settles.
        let tree;
        for (let i = 0; i < 5; i++) {
            cursor = 0;
            tree = component(props());
            const effects = pendingEffects.splice(0);
            if (effects.length === 0) break;
            effects.forEach(effect => effect());
        }
        return tree;
    };
    return {hooks, render};
}

test("FieldSelectWithCreate offers to create a typed name and reports it", () => {
    const selected = [];
    let currentProps = {
        value: undefined,
        options: [{value: "Existing", label: "Existing", description: "Custom Java Class"}],
        createPrefix: "Create class",
        isValidNewValue: name => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name),
        placeholder: "Select",
        onSelectElement: value => selected.push(value),
    };
    const harness = createHarness(null, null);
    const react = {...React, ...harness.hooks};
    const patternfly = new Proxy({}, {get: (_target, name) => name});
    const {FieldSelectWithCreate} = loadTsx(path.join(webview, "shared", "ui", "FieldSelectWithCreate.tsx"), {
        react,
        "@patternfly/react-core": patternfly,
        "@patternfly/react-icons": {TimesIcon: "TimesIcon"},
    });
    const h = createHarness(FieldSelectWithCreate, () => currentProps);
    Object.assign(react, h.hooks);
    const options = tree => nodes(tree).filter(node => node.type === "SelectOption").map(node => ({
        value: node.props.value, text: node.props.children, disabled: node.props.isDisabled ?? false,
    }));
    // The text input lives in the Select's toggle render prop.
    const type = text => nodes(nodes(h.render()).find(node => node.type === "Select").props.toggle(null))
        .find(node => node.type === "TextInputGroupMain").props.onChange({}, text);

    assert.deepEqual(options(h.render()).map(o => o.value), ["Existing"]);

    type("MyProcessor");
    assert.deepEqual(options(h.render()), [{value: "MyProcessor", text: 'Create class "MyProcessor"', disabled: false}]);

    type("Exist");
    assert.deepEqual(options(h.render()).map(o => o.value), ["Exist", "Existing"]);

    type("my processor");
    const invalid = options(h.render());
    assert.equal(invalid.length, 1);
    assert.equal(invalid[0].disabled, true);

    type("MyProcessor");
    const select = nodes(h.render()).find(node => node.type === "Select");
    select.props.onSelect({}, "MyProcessor");
    assert.deepEqual(selected, ["MyProcessor"]);
});

test("Process ref accepts a new class name and the plus button generates the Processor from the template", async () => {
    const changes = [];
    const infra = {
        saved: [],
        opened: [],
        onGetCustomCode: async () => undefined,
        onSaveCustomCode: (name, code, active) => infra.saved.push({name, code, active}),
        onInternalConsumerClick: (...args) => infra.opened.push(args[3]),
    };
    const stores = {
        integration: {integration: {}, setIntegration: () => {}, files: [{name: "Existing.java"}, {name: "route.camel.yaml"}], variables: []},
        designer: {setSelectedStep: () => {}, beans: [], selectedStep: undefined, stepDoubleClicked: false, setStepDoubleClicked: () => {}},
        properties: {propertyFilter: "", changedOnly: false, requiredOnly: false, sensitiveOnly: false},
    };
    const holder = {};
    const react = {...React, useState: (...a) => holder.hooks.useState(...a), useRef: (...a) => holder.hooks.useRef(...a), useEffect: (...a) => holder.hooks.useEffect(...a)};
    const patternfly = new Proxy({}, {get: (_target, name) => name});
    const noop = new Proxy({}, {get: () => () => undefined});
    const mocks = {
        react,
        "@patternfly/react-core": patternfly,
        "./DslPropertyField.css": {},
        "@patternfly/react-icons": new Proxy({}, {get: (_target, name) => name}),
        "@karavan-core/api/CamelUtil": {CamelUtil: noop},
        "@karavan-core/model/CamelMetadata": {CamelMetadataApi: noop},
        "@karavan-core/api/CamelDefinitionApiExt": {CamelDefinitionApiExt: noop},
        "@karavan-core/api/CamelDefinitionApi": {CamelDefinitionApi: noop},
        "@karavan-core/model/CamelDefinition": {},
        "@karavan-core/api/TemplateApi": {TemplateApi: {generateCode: (type, name) => `class ${name} implements ${type} {}`}},
        "@karavan-core/api/SpiBeanApi": {SpiBeanApi: {findByInterfaceType: () => [], findByInterfaceTypeSimple: () => []}},
        "@karavan-core/model/KameletModels": {},
        "@karavan-core/model/ComponentModels": {},
        "@karavan-core/model/IntegrationDefinition": {},
        "./ExpressionField": {ExpressionField: "ExpressionField"},
        "../../utils/CamelUi": {CamelUi: noop},
        "./ComponentPropertyField": {ComponentPropertyField: "ComponentPropertyField"},
        "./KameletPropertyField": {KameletPropertyField: "KameletPropertyField"},
        "./ObjectField": {ObjectField: "ObjectField"},
        "./ConfigurationSelectorModal": {ConfigurationSelectorModal: "ConfigurationSelectorModal"},
        "../../utils/InfrastructureAPI": {InfrastructureAPI: infra},
        "zustand/shallow": {shallow: () => true},
        "./BeanProperties": {BeanProperties: "BeanProperties"},
        "./PropertyPlaceholderDropdown": {PropertyPlaceholderDropdown: "PropertyPlaceholderDropdown"},
        "./VariablesDropdown": {VariablesDropdown: "VariablesDropdown"},
        "./PropertyUtil": {PropertyUtil: {hasDslPropertyValueChanged: () => false}},
        "../PropertyStore": {NO_INFRA_BUTTON_PROPERTIES: [], usePropertiesStore: select => select(stores.properties)},
        "../../utils/ValidatorUtils": {isSensitiveFieldValid: () => true},
        "../../utils/EventBus": {EventBus: noop},
        "../../utils/CamelDefaultStepProperty": {CamelDefaultStepProperty: noop},
        "@features/project/designer/DesignerStore": {
            useIntegrationStore: select => select(stores.integration),
            useDesignerStore: select => select(stores.designer),
        },
        "@features/project/designer/property/property/DslPropertyFieldSelect": {DslPropertyFieldSelect: "DslPropertyFieldSelect"},
        "@features/project/designer/utils/MediaTypes": {MEDIA_TYPES: []},
        "@features/project/designer/property/property/DslPropertyFieldSelectScrollable": {DslPropertyFieldSelectScrollable: "DslPropertyFieldSelectScrollable"},
        "@shared/ui/FieldSelectWithCreate": {FieldSelectWithCreate: "FieldSelectWithCreate"},
        "@features/project/designer/property/property/FileReferenceDropdown": {FileReferenceDropdown: "FileReferenceDropdown"},
    };
    const {DslPropertyField} = loadTsx(path.join(webview, "features", "project", "designer", "property", "property", "DslPropertyField.tsx"), mocks);
    const property = {
        name: "ref", displayName: "Ref", type: "string", javaType: "org.apache.camel.Processor",
        isArray: false, isObject: false, required: true, description: "", label: "", enumVals: "",
    };
    let value;
    const h = createHarness(DslPropertyField, () => ({
        property, value, expressionEditor: "ExpressionEditor",
        onPropertyChange: (field, v) => changes.push([field, v]),
    }));
    holder.hooks = h.hooks;
    const field = () => nodes(h.render()).find(node => node.type === "FieldSelectWithCreate");
    const plusButton = () => nodes(field().props.utilities).find(node => node.type === "Button");

    // Ref must be a field where a class that does not exist yet can be typed.
    assert.ok(field(), "Ref should render a select that can create a new value");
    assert.deepEqual(field().props.options.map(o => o.value), ["Existing"]);
    assert.equal(field().props.isValidNewValue("MyProcessor"), true);
    assert.equal(field().props.isValidNewValue("my processor"), false);
    assert.equal(field().props.isValidNewValue("1Processor"), false);
    assert.equal(plusButton().props.isDisabled, true);

    // Choosing the new name stores it as the ref.
    field().props.onSelectElement("MyProcessor");
    assert.deepEqual(changes, [["ref", "MyProcessor"]]);

    // Once the ref is set, plus creates MyProcessor.java from the template and opens it.
    value = "MyProcessor";
    assert.equal(plusButton().props.isDisabled, false);
    plusButton().props.onClick({});
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(infra.saved, [{name: "MyProcessor", code: "class MyProcessor implements org.apache.camel.Processor {}", active: true}]);
    assert.deepEqual(infra.opened, ["MyProcessor.java"]);

    // Clearing the field also clears the ref.
    field().props.onClear();
    assert.deepEqual(changes.at(-1), ["ref", undefined]);
});
