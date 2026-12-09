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
import React, {useEffect} from 'react';
import {useTraceStore} from "./useTraceStore";
import {Label} from "@patternfly/react-core";
import {Table, Tbody, Td, Th, Thead, Tr} from "@patternfly/react-table";
import {ArrowLeftIcon, ArrowRightIcon} from "@patternfly/react-icons";

export function TraceInfoPanelNodes() {

    const activeNode = useTraceStore(state => state.activeNode);
    const setActiveNode = useTraceStore(state => state.setActiveNode);
    const selectedNodes = useTraceStore(state => state.selectedNodes);

    useEffect(() => {
        setActiveNode(selectedNodes?.at(0))
    }, [selectedNodes])

    return (
        <Table aria-label="Clickable table" variant={"compact"} isStickyHeader borders>
            <Thead>
                <Tr>
                    <Th modifier='fitContent' screenReaderText="pass"/>
                    <Th modifier={"fitContent"}>UID</Th>
                    <Th>Step</Th>
                    <Th>Route ID & Location</Th>
                    <Th textCenter modifier={"fitContent"}>State</Th>
                    <Th>Timestamp</Th>
                </Tr>
            </Thead>
            <Tbody>
                {selectedNodes.map((node) => (
                    <Tr style={{verticalAlign: 'middle'}}
                        key={node.uid}
                        onRowClick={() => setActiveNode(node)}
                        isSelectable
                        isClickable
                        isRowSelected={activeNode.uid === node.uid}
                    >
                        <Td textCenter>
                            {node?.first && <ArrowRightIcon/>}
                            {node?.last && <ArrowLeftIcon/>}
                        </Td>
                        <Td>{node.uid}</Td>
                        <Td>
                            <div style={{display: "flex", flexDirection: "row", gap: 3}}>
                                {node.nodeShortName === "from" && <p>{node.nodeShortName}[{node.nodeLabel}]</p>}
                                {["to", "toD", "wireTap"].includes(node.nodeShortName) && <p>{node.nodeLabel}</p>}
                                {!["from", "to", "toD", "wireTap"].includes(node.nodeShortName) && <p>{node.nodeShortName}</p>}
                                <Label isCompact variant={"outline"}>{node.nodeId}</Label>
                            </div>

                        </Td>
                        <Td>
                            <div style={{display: "flex", flexDirection: "column"}}>
                                <p>{node.routeId}</p>
                                <p>{node.location}</p>
                            </div>
                        </Td>
                        <Td textCenter>{node?.done ? "Done" : (node?.failed ? "Failed" : "WIP")}</Td>
                        <Td modifier={"fitContent"}>
                            {node ? new Date(node?.timestamp).toISOString() : ""}
                        </Td>
                    </Tr>
                ))}
            </Tbody>
        </Table>
    );
}