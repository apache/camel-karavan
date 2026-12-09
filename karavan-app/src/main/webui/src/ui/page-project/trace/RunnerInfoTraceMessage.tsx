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
import React, {useEffect, useState} from 'react';
import {CodeBlock, CodeBlockCode, Content, Flex, Tab, Tabs, TabTitleText} from '@patternfly/react-core';
import {Table, Tbody, Td, Th, Thead, Tr} from "@patternfly/react-table";
import {useTraceStore} from "./useTraceStore";
import {useTraceHook} from "./useTraceHook";

interface Props {
    tab: string;
}

export function RunnerInfoTraceMessage (props: Props) {

    const {tab} = props;
    const activeNode = useTraceStore(state => state.activeNode);
    const [variableName, setVariableName] = useState<string | number>();
    const {variables, headers, properties, body} = useTraceHook();
    const variable = variables?.filter(v => v.key === variableName)?.at(0);

    useEffect(() => {
        setVariableName(variables?.at(0)?.key);
    }, [tab, activeNode])

    function getBody() {
        return (
            <CodeBlock title="Body">
                <CodeBlockCode id="code-content">{body}</CodeBlockCode>
            </CodeBlock>
        )
    }

    function getVariableValue() {
        if (variable?.value !== undefined) {
            const isObject = variable?.value instanceof Object;
            return (
                <CodeBlock title="Body">
                    <CodeBlockCode id="code-content">{isObject ? JSON.stringify(variable.value) : variable.value}</CodeBlockCode>
                </CodeBlock>
            )
        }
    }

    function getVariableType() {
        if (variable?.value !== undefined) {
            return (
                <Flex gap={{default: "gap"}}>
                    <Content component={"p"}>Type:</Content>
                    <Content component={"h6"}>{variable.type}</Content>
                </Flex>
            )
        }
    }

    function getHeaders() {
        return (
            <Table aria-label="Simple table" variant={'compact'} borders={true} isStickyHeader>
                <Thead>
                    <Tr>
                        <Th>Key</Th>
                        <Th>Type</Th>
                        <Th>Value</Th>
                    </Tr>
                </Thead>
                <Tbody>
                    {headers.map((header: any, index: number) => (
                        <Tr key={header[0] + "-" + index}>
                            <Td dataLabel={'key'}>{header.key}</Td>
                            <Td dataLabel={'type'}>{header.type}</Td>
                            <Td dataLabel={'value'}>{header.value}</Td>
                        </Tr>
                    ))}
                </Tbody>
            </Table>
        )
    }

    function getProperties() {
        return (
            <Table aria-label="Simple table" variant={'compact'} borders={true} isStickyHeader>
                <Thead>
                    <Tr>
                        <Th>Key</Th>
                        <Th>Type</Th>
                        <Th>Value</Th>
                    </Tr>
                </Thead>
                <Tbody>
                    {properties.map((header: any, index: number) => (
                        <Tr key={header[0] + "-" + index}>
                            <Td dataLabel={'key'}>{header.key}</Td>
                            <Td dataLabel={'type'}>{header.type}</Td>
                            <Td dataLabel={'value'}>{header.value}</Td>
                        </Tr>
                    ))}
                </Tbody>
            </Table>
        )
    }

    return (
        <>
            {tab === 'variables' && variables.length > 0 &&
                <>
                    <Tabs key={variableName} activeKey={variableName} onSelect={(event, eventKey) => setVariableName(eventKey)}>
                        {variables.map(v => (<Tab key={v.key} eventKey={v.key} title={<TabTitleText>{v.key}</TabTitleText>}/>))}
                    </Tabs>
                    {getVariableType()}
                </>
            }
            <div className="scrollable">
                {tab === 'variables' && getVariableValue()}
                {tab === 'body' && getBody()}
                {tab === 'headers' && getHeaders()}
                {tab === 'properties' && getProperties()}
            </div>
        </>
    );
}