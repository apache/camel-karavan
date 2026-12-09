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
import React, {useState} from 'react';
import {Content, Label, Tab, Tabs, TabTitleText} from "@patternfly/react-core";
import {TraceInfoPanelNodes} from "./TraceInfoPanelNodes";
import {RunnerInfoTraceMessage} from "./RunnerInfoTraceMessage";
import {Group, Panel, Separator} from "react-resizable-panels";
import {useTraceHook} from "./useTraceHook";

export function TraceInfoPanel() {

    const [tab, setTab] = useState<string | number>('variables');
    const {variables, headers, properties, activeNode} = useTraceHook();

    return (
        <Group orientation="vertical" style={{gap: 2}}>
            <Panel defaultSize={"30%"} minSize={"10%"}>
                <TraceInfoPanelNodes/>
            </Panel>
            <Separator style={{height: '3px', backgroundColor: 'var(--pf-t--global--background--color--primary--default)'}}/>
            <Panel defaultSize={"50%"}  minSize={"20%"} style={{padding: 16}}>
                <Content component={"h6"}>
                    <div style={{display: "flex", alignItems: "center", gap: 6}}>
                        <p>Message</p>
                        {activeNode && <Label isCompact>{activeNode?.nodeLabel}</Label>}
                    </div>
                </Content>
                <Tabs activeKey={tab} onSelect={(event, eventKey) => setTab(eventKey)}>
                    <Tab eventKey={'variables'} title={
                        <TabTitleText>
                            <div style={{display: "flex", alignItems: "center", gap: 6}}>
                                <p>Variables</p>
                                {variables?.length > 0 && <Label isCompact>{variables?.length}</Label>}
                            </div>
                        </TabTitleText>
                    }/>
                    <Tab eventKey={'body'} title={<TabTitleText>Body</TabTitleText>}/>
                    <Tab eventKey={'headers'} title={
                        <TabTitleText>
                            <div style={{display: "flex", alignItems: "center", gap: 6}}>
                                <p>Headers</p>
                                {headers?.length > 0 && <Label isCompact>{headers?.length}</Label>}
                            </div>
                        </TabTitleText>
                    }/>
                    <Tab eventKey={'properties'} title={
                        <TabTitleText>
                            <div style={{display: "flex", alignItems: "center", gap: 6}}>
                                <p>Properties</p>
                                {properties?.length > 0 && <Label isCompact>{properties?.length}</Label>}
                            </div>
                        </TabTitleText>
                    }/>
                </Tabs>
                <RunnerInfoTraceMessage tab={tab?.toString()}/>
            </Panel>
        </Group>
    );
}