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
import React from 'react';
import {Bullseye, EmptyState, EmptyStateVariant,} from '@patternfly/react-core';
import {InnerScrollContainer, OuterScrollContainer, Table, Tbody, Td, Th, Thead, Tr} from '@patternfly/react-table';
import {SearchIcon} from "@patternfly/react-icons";
import {TraceTableRow} from "./TraceTableRow";
import {useTraceHook} from "./useTraceHook";

export function TraceTable() {

    const {firstNodes} = useTraceHook()

    function getEmptyTable() {
        return (
            <Tr>
                <Td colSpan={8}>
                    <Bullseye>
                        <Bullseye>
                            <EmptyState variant={EmptyStateVariant.sm} titleText="No results found" icon={SearchIcon} headingLevel="h2"/>
                        </Bullseye>
                    </Bullseye>
                </Td>
            </Tr>
        )
    }

    return (
        <OuterScrollContainer>
            <InnerScrollContainer>
                <Table aria-label="Files" variant={"compact"} className={"files-table"} isStickyHeader>
                    <Thead>
                        <Tr>
                            <Th key='uid'>UID</Th>
                            <Th key='exchangeId'>ExchangeId</Th>
                            <Th key='location'>Location</Th>
                            <Th key='routeId'>Route ID</Th>
                            <Th key='status' textCenter>Status</Th>
                            <Th key='timestamp' modifier={"fitContent"}>Updated</Th>
                        </Tr>
                    </Thead>
                    <Tbody>
                        {firstNodes.map((node: any) => <TraceTableRow key={node?.uid} node={node}/>)}
                        {firstNodes.length === 0 && getEmptyTable()}
                    </Tbody>
                </Table>
            </InnerScrollContainer>
        </OuterScrollContainer>
    );
}