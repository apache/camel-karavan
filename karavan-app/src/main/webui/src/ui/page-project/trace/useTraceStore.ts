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
import {create} from "zustand";

interface TraceState {
    activeNode?: any;
    nodes: any[];
    selectedNodes: any[];
    exchangeId?: string;

    setActiveNode: (activeNode?: any) => void;
    setNodes: (nodes: any[]) => void;
    setSelectedNodes: (selectedNodes: any[]) => void;
    setExchangeId: (exchangeId?: string) => void;
}

export const useTraceStore = create<TraceState>((set, get) => ({
    activeNode: {},
    nodes: [],
    selectedNodes: [],

    setActiveNode: (activeNode?: any) => set({activeNode}),
    setNodes: (nodes: any[]) => set({nodes}),
    setSelectedNodes: (selectedNodes: any[]) => set({selectedNodes}),
    setExchangeId: (exchangeId: string) => {
        const selectedNodes = get().nodes?.filter((node: any) => node.exchangeId === exchangeId).sort((a, b) => a.uid - b.uid);
        set({exchangeId, selectedNodes});
    },
}));