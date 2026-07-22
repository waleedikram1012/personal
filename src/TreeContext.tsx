import React, { createContext, useContext, useState, ReactNode } from "react";
import { TreeNode } from "./types";

interface TreeContextType {
  nodes: Record<string, TreeNode>;
  rootIds: string[];
  focusedNodeId: string | null;
  addNode: (node: TreeNode) => void;
  addNodes: (newNodes: TreeNode[]) => void;
  updateNodeStatus: (id: string, status: "open" | "solved") => void;
  setFocusedNode: (id: string | null) => void;
  getChildren: (parentId: string | null) => TreeNode[];
  getPathToNode: (id: string) => TreeNode[];
}

const TreeContext = createContext<TreeContextType | undefined>(undefined);

export function TreeProvider({ children }: { children: ReactNode }) {
  const [nodes, setNodes] = useState<Record<string, TreeNode>>({});
  const [rootIds, setRootIds] = useState<string[]>([]);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);

  const addNode = (node: TreeNode) => {
    setNodes((prev) => ({ ...prev, [node.id]: node }));
    if (node.parentId === null) {
      setRootIds((prev) => [...prev, node.id]);
    }
  };

  const addNodes = (newNodes: TreeNode[]) => {
    setNodes((prev) => {
      const updated = { ...prev };
      newNodes.forEach((n) => {
        updated[n.id] = n;
      });
      return updated;
    });
    
    const newRoots = newNodes.filter(n => n.parentId === null).map(n => n.id);
    if (newRoots.length > 0) {
      setRootIds(prev => [...prev, ...newRoots]);
    }
  };

  const updateNodeStatus = (id: string, status: "open" | "solved") => {
    setNodes((prev) => {
      if (!prev[id]) return prev;
      return {
        ...prev,
        [id]: { ...prev[id], status },
      };
    });
  };

  const setFocusedNode = (id: string | null) => {
    setFocusedNodeId(id);
  };

  const getChildren = (parentId: string | null) => {
    return Object.values(nodes)
      .filter((n) => n.parentId === parentId)
      .sort((a, b) => a.createdAt - b.createdAt);
  };

  const getPathToNode = (id: string) => {
    const path: TreeNode[] = [];
    let currentId: string | null = id;
    while (currentId && nodes[currentId]) {
      path.unshift(nodes[currentId]);
      currentId = nodes[currentId].parentId;
    }
    return path;
  };

  return (
    <TreeContext.Provider
      value={{
        nodes,
        rootIds,
        focusedNodeId,
        addNode,
        addNodes,
        updateNodeStatus,
        setFocusedNode,
        getChildren,
        getPathToNode,
      }}
    >
      {children}
    </TreeContext.Provider>
  );
}

export function useTree() {
  const context = useContext(TreeContext);
  if (!context) {
    throw new Error("useTree must be used within a TreeProvider");
  }
  return context;
}
