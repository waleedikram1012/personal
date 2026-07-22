/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { TreeProvider } from "./TreeContext";
import Sidebar from "./components/Sidebar";
import FocusView from "./components/FocusView";
import { Network } from "lucide-react";

export default function App() {
  return (
    <TreeProvider>
      <div className="flex h-screen w-full bg-[#F8FAFC] text-slate-900 font-sans overflow-hidden">
        {/* Sidebar for Workflow Tree Navigation */}
        <Sidebar />
        
        {/* Main Focus Area */}
        <main className="flex-1 flex flex-col relative h-full overflow-hidden">
          <FocusView />
        </main>
      </div>
    </TreeProvider>
  );
}
