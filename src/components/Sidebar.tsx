import React, { useState } from "react";
import { useTree } from "../TreeContext";
import { ChevronRight, ChevronDown, CheckCircle2, Circle } from "lucide-react";
import { TreeNode } from "../types";

export default function Sidebar() {
  const { rootIds, getChildren } = useTree();

  return (
    <aside className="w-64 h-full bg-white border-r border-slate-200 flex flex-col">
      <div className="p-4 border-b border-slate-200">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-6 h-6 bg-indigo-600 rounded-md flex items-center justify-center text-white font-bold text-xs">A</div>
          <h1 className="text-sm font-semibold tracking-tight">Arbor</h1>
        </div>
        <p className="text-[10px] text-slate-500 mt-1 font-medium hidden">Hierarchical Workflow</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {rootIds.length === 0 ? (
          <div className="text-sm text-slate-400 text-center mt-10">
            Start a conversation to build your workflow tree.
          </div>
        ) : (
          rootIds.map((id) => <SidebarNode key={id} id={id} level={0} />)
        )}
      </div>
    </aside>
  );
}

function SidebarNode({ id, level }: { id: string; level: number }) {
  const { nodes, getChildren, focusedNodeId, setFocusedNode, updateNodeStatus } = useTree();
  const [expanded, setExpanded] = useState(true);

  const node = nodes[id];
  const children = getChildren(id);
  const isFocused = focusedNodeId === id;

  if (!node) return null;

  // For a cleaner sidebar, we might only show user questions or model branch titles
  const displayName = node.title || (node.role === 'user' ? node.content : "AI Summary");
  const truncatedName = displayName.length > 40 ? displayName.substring(0, 40) + "..." : displayName;

  return (
    <div className="flex flex-col mb-1">
      <div
        className={`flex items-center gap-1.5 py-1.5 px-2 rounded-lg cursor-pointer transition-colors ${
          isFocused ? "bg-indigo-50 text-indigo-700 font-medium" : "text-slate-600 hover:bg-slate-100"
        }`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={() => setFocusedNode(id)}
      >
        <button
          className={`p-0.5 rounded-md hover:bg-slate-200 transition-colors ${
            children.length === 0 ? "invisible" : ""
          }`}
          onClick={(e) => {
            e.stopPropagation();
            setExpanded(!expanded);
          }}
        >
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
        
        <button 
          className="text-slate-400 hover:text-emerald-500 transition-colors shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            updateNodeStatus(id, node.status === 'solved' ? 'open' : 'solved');
          }}
        >
          {node.status === "solved" ? (
            <CheckCircle2 size={14} className="text-emerald-500" />
          ) : (
            <Circle size={14} />
          )}
        </button>

        <span className={`text-sm truncate select-none flex-1 ${node.role === 'user' ? 'font-medium text-slate-800' : 'text-slate-500'}`}>
          {truncatedName}
        </span>
      </div>

      {expanded && children.length > 0 && (
        <div className="flex flex-col">
          {children.map((child) => (
            <SidebarNode key={child.id} id={child.id} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
