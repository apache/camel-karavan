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
import {useProjectStore} from "@stores/ProjectStore";
import {useEffect} from "react";
import {useTraceStore} from "./useTraceStore";
import {CamelStatus} from "@models/ProjectModels";

/** The dev console's `trace` answer of the first container, parsed; `{}` when there is none or it is not JSON. */
function traceOf(statuses: CamelStatus[]): any {
    const status = statuses?.at(0)?.statuses?.find(s => s.name === 'trace')?.status;
    if (!status) {
        return {};
    }
    try {
        return JSON.parse(status);
    } catch {
        return {};
    }
}

export function useTraceHook() {

    const camelTraces = useProjectStore((s) => s.camelTraces);
    const setNodes = useTraceStore(state => state.setNodes);
    const allNodes = useTraceStore(state => state.nodes);

    const activeNode = useTraceStore(state => state.activeNode);
    const message = activeNode?.message;
    const headers: any[] = message?.headers ? [...message.headers] : [];
    const properties: any[] = message?.exchangeProperties ? [...message.exchangeProperties] : [];
    const variables: any[] = message?.exchangeVariables ? [...message.exchangeVariables] : [];
    const body = message?.body?.value;

    const uniqueNodesMap = new Map();

    allNodes.forEach((node: any) => {
        if (node.first === true) {
            const existing = uniqueNodesMap.get(node.exchangeId);

            // If the exchangeId isn't tracked yet, OR the current node has a smaller uid, save it.
            if (!existing || node.uid < existing.uid) {
                uniqueNodesMap.set(node.exchangeId, node);
            }
        }
    });

// Extract the unique nodes from the map and apply your original sort
    const firstNodes: any[] = Array.from(uniqueNodesMap.values())
        .sort((a: any, b: any) => (b.uid > a.uid ? 1 : -1));

    useEffect(() => {
        const trace: any = traceOf(camelTraces);
        const nodes = (trace?.trace?.traces || []);
        setNodes(nodes);
    }, [camelTraces])

    return {
        firstNodes,
        allNodes,
        headers,
        properties,
        variables,
        body,
        activeNode
    }
}