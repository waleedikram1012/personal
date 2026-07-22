import React, { useState } from "react";
import { useTree } from "../TreeContext";
import { ChevronRight, Send, Loader2, GitBranchPlus, FileText, Network } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { generateId } from "../lib/utils";
import { TreeNode, ChatResponse } from "../types";

export default function FocusView() {
  const { focusedNodeId, getPathToNode, getChildren, nodes, addNode, addNodes, setFocusedNode } = useTree();
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const path = focusedNodeId ? getPathToNode(focusedNodeId) : [];
  const currentChildren = getChildren(focusedNodeId);
  const currentNode = focusedNodeId ? nodes[focusedNodeId] : null;

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return;

    const userNode: TreeNode = {
      id: generateId(),
      parentId: focusedNodeId,
      role: "user",
      content: inputText.trim(),
      status: "open",
      createdAt: Date.now(),
    };

    addNode(userNode);
    setInputText("");
    setIsLoading(true);

    try {
      // Build history
      const history = path.map((n) => ({ role: n.role, content: n.content }));
      
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userNode.content, history }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || "Failed to fetch response");
      }

      const data: ChatResponse = await res.json();
      
      const newNodes: TreeNode[] = [];
      
      // Summary node is the immediate response
      const summaryNode: TreeNode = {
        id: generateId(),
        parentId: userNode.id,
        role: "model",
        content: data.summary,
        status: "open",
        createdAt: Date.now(),
      };
      newNodes.push(summaryNode);

      // Branches are children of the summary
      if (Array.isArray(data.branches)) {
        data.branches.forEach((b, i) => {
          newNodes.push({
            id: generateId(),
            parentId: summaryNode.id,
            role: "model",
            title: b.title || "Branch",
            content: b.content,
            status: "open",
            createdAt: Date.now() + i + 1, // slight offset to maintain order
          });
        });
      }

      addNodes(newNodes);
      
      // Auto-focus the user's question, or the summary if no branches
      // Actually, auto-focusing the summary node is best so they see the branches
      setFocusedNode(summaryNode.id);
      
    } catch (error) {
      console.error(error);
      const errorNode: TreeNode = {
        id: generateId(),
        parentId: userNode.id,
        role: "model",
        content: "Sorry, I encountered an error. Please try again. " + (error instanceof Error ? error.message : ""),
        status: "open",
        createdAt: Date.now(),
      };
      addNode(errorNode);
      setFocusedNode(errorNode.id);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Breadcrumbs Header */}
      <header className="h-14 border-b border-slate-200 bg-white flex items-center justify-between px-6 shrink-0 z-20 text-xs">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setFocusedNode(null)}
            className="text-slate-400 hover:text-slate-900 transition-colors"
          >
            Root
          </button>
          {path.map((node, i) => (
            <React.Fragment key={node.id}>
              <ChevronRight size={14} className="text-slate-300" />
              <button
                onClick={() => setFocusedNode(node.id)}
                className={`transition-colors max-w-[200px] truncate ${
                  i === path.length - 1 ? "font-bold text-indigo-600" : "text-slate-400 hover:text-slate-900"
                }`}
              >
                {node.title || (node.role === 'user' ? node.content : "AI Response")}
              </button>
            </React.Fragment>
          ))}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-3xl mx-auto flex flex-col gap-8 pb-32">
          
          {/* Focused Node Context */}
          {currentNode && (
            <div className="bg-white border-2 border-indigo-500 rounded-2xl shadow-xl p-6 relative mb-4">
              {currentNode.title && (
                <div className="absolute -top-3 left-6 px-3 py-1 bg-indigo-500 text-white text-[10px] font-bold rounded-full uppercase tracking-widest italic">
                  Primary Node
                </div>
              )}
              {currentNode.title && (
                <h2 className="text-lg font-bold text-slate-800 mb-2 flex items-center gap-2 mt-2">
                  <GitBranchPlus size={18} className="text-indigo-600" />
                  {currentNode.title}
                </h2>
              )}
              <div className="text-slate-600 leading-relaxed font-medium">
                <div className="prose prose-slate prose-sm max-w-none">
                  <ReactMarkdown>{currentNode.content}</ReactMarkdown>
                </div>
              </div>
            </div>
          )}

          {!currentNode && currentChildren.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-center mt-20">
              <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
                <Network size={32} />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Hierarchical Workflows</h2>
              <p className="text-slate-500 max-w-md">
                Start a conversation. Follow-up questions will create nested branches, keeping the top-level workflow clean and organized.
              </p>
            </div>
          )}

          {/* Children / Replies */}
          {currentChildren.length > 0 && (
            <div className="flex flex-col gap-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
                {currentNode ? "Nested Branches & Replies" : "Conversations"}
              </h3>
              {currentChildren.map((child) => (
                <ChildCard key={child.id} node={child} />
              ))}
            </div>
          )}
          
          {isLoading && (
            <div className="flex items-center gap-3 text-slate-500 animate-pulse bg-white border border-indigo-100 shadow-sm p-4 rounded-xl self-start">
              <Loader2 size={16} className="animate-spin text-indigo-500" />
              <span className="text-sm font-medium">Arbor is generating structural branches...</span>
            </div>
          )}

        </div>
      </div>

      {/* Input Area */}
      <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white via-white to-transparent pt-12">
        <div className="max-w-3xl mx-auto relative group flex items-center gap-3 bg-white rounded-2xl shadow-2xl border border-indigo-100 p-2">
          <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0 text-indigo-600">
             <Send size={18} />
          </div>
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={currentNode ? `Reply to "${currentNode.title || currentNode.content.substring(0, 20)}..."` : "Ask a question to start a workflow..."}
            className="flex-1 bg-transparent py-3 text-sm focus:outline-none"
          />
          <button
            onClick={handleSend}
            disabled={!inputText.trim() || isLoading}
            className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-colors shrink-0"
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <p className="text-center text-[11px] text-slate-400 font-medium mt-3">
          Shift+Enter for new line. Each reply creates a new branch.
        </p>
      </div>
    </div>
  );
}

function ChildCard({ node }: { node: TreeNode }) {
  const { setFocusedNode, getChildren } = useTree();
  const children = getChildren(node.id);
  
  const isModel = node.role === 'model';
  
  return (
    <div 
      onClick={() => setFocusedNode(node.id)}
      className={`p-4 rounded-xl cursor-pointer transition-all ${
        isModel ? "bg-white border border-slate-200 shadow-sm hover:border-indigo-300 group" : "bg-white border-2 border-indigo-100 shadow-md group"
      }`}
    >
      {node.title && (
        <div className="flex justify-between items-start mb-2">
          <span className="text-[9px] text-indigo-500 font-bold uppercase">Sub-task</span>
          <div className="w-2 h-2 rounded-full bg-indigo-400"></div>
        </div>
      )}
      {node.title && (
        <h4 className="text-xs font-bold mb-2 group-hover:text-indigo-600 flex items-center gap-2 text-slate-800">
          <FileText size={14} className="text-indigo-500" />
          {node.title}
        </h4>
      )}
      <div className="text-slate-500 text-[10px] leading-relaxed line-clamp-4">
                <div className="prose prose-slate prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-ol:my-1">
                  <ReactMarkdown>{node.content}</ReactMarkdown>
                </div>
      </div>
      
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {children.length > 0 && (
            <span className="px-2 py-1 bg-slate-100 text-slate-500 text-[11px] font-bold rounded-md">
              {children.length} {children.length === 1 ? "Branch" : "Branches"}
            </span>
          )}
        </div>
        <div className="text-[10px] font-bold text-indigo-600 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          Open Branch <ChevronRight size={14} />
        </div>
      </div>
    </div>
  );
}
