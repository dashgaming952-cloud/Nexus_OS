# NEXUS OS — Interactive Operating Systems Workbench

NEXUS OS is a 100% client-side, static educational workbench for Operating Systems built exclusively with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+ Modules)**.

- **Zero frameworks** (no React, Vue, Angular, Svelte, or TypeScript)
- **Zero backend / database** (all state persists locally in `localStorage`)
- **Zero build step** (deploy the files directly to any static host)

---

## Project Structure

```text
NEXUS-OS/
├── index.html
├── README.md
├── assets/
│   ├── icons/nexus-logo.svg
│   └── images/
├── css/
│   ├── style.css
│   ├── layout.css
│   ├── components.css
│   ├── modules.css
│   └── responsive.css
└── js/
    ├── app.js
    ├── navigation.js
    ├── storage.js
    ├── progress.js
    ├── views.js
    ├── modules/
    │   ├── module1.js
    │   ├── module2.js
    │   ├── module3.js
    │   ├── module4.js
    │   └── module5.js
    ├── algorithms/
    │   ├── cpu-scheduling.js
    │   ├── synchronization.js
    │   ├── bankers-algorithm.js
    │   ├── memory-allocation.js
    │   ├── page-replacement.js
    │   ├── disk-scheduling.js
    │   └── file-allocation.js
    └── simulations/
        ├── process-simulation.js
        ├── semaphore-simulation.js
        ├── deadlock-simulation.js
        ├── memory-simulation.js
        └── disk-simulation.js
```

---

## Running Locally

Because NEXUS OS uses native JavaScript ES6 modules (`<script type="module">`), browsers require an HTTP/HTTPS origin due to `file://` CORS restrictions.

Start any static server in the project root:

```bash
# Python 3
python -m http.server 8080

# Or Node / npx (no project dependencies needed)
npx serve .
```

Then open `http://localhost:8080` in your browser.

---

## Static Deployment

Upload or connect this repository directly to:
- **Cloudflare Pages**: Build command: *(none)*, Output directory: `/`
- **GitHub Pages**: Serve directly from `main` branch root `/`
- **Netlify**: Publish directory: `.` (no build command)
- **Vercel Static Hosting**: Framework preset: `Other`, Output directory: `.`

---

## Implemented Modules & Practicals Checklist

### Module 01: OS Fundamentals & Process Management
- [x] System Calls & User/Kernel Mode Switch
- [x] PCB & 5-State Process Transitions
- [x] Context Switch & `fork()` Process Tree

### Module 02: CPU Scheduling
- [x] FCFS
- [x] SJF (Non-Preemptive)
- [x] SRTF (Preemptive)
- [x] Non-Preemptive Priority
- [x] Preemptive Priority
- [x] Round Robin
- [x] Multilevel Queue (MLQ)
- [x] Multilevel Feedback Queue (MLFQ)

### Module 03: Synchronization & Deadlocks
- [x] Peterson's Solution
- [x] Binary & Counting Semaphores
- [x] Producer-Consumer Problem
- [x] Readers-Writers Problem
- [x] Dining Philosophers Problem
- [x] Resource Allocation Graph (RAG)
- [x] Banker's Algorithm (Safety & Resource Request)
- [x] Deadlock Detection & Recovery

### Module 04: Memory Management & Virtual Memory
- [x] First Fit
- [x] Best Fit
- [x] Worst Fit
- [x] Paging Address Translation
- [x] Segmentation Address Translation
- [x] FIFO Page Replacement
- [x] Optimal Page Replacement
- [x] LRU Page Replacement
- [x] Second Chance (Clock) Page Replacement
- [x] LFU Page Replacement
- [x] MFU Page Replacement
- [x] Frame Allocation (Equal & Proportional)

### Module 05: File Systems & Disk Scheduling
- [x] File Operations & Open-File Table
- [x] Directory Structures
- [x] Contiguous File Allocation
- [x] Linked File Allocation
- [x] Indexed File Allocation
- [x] FCFS Disk Scheduling
- [x] SSTF Disk Scheduling
- [x] SCAN Disk Scheduling
- [x] C-SCAN Disk Scheduling
- [x] LOOK Disk Scheduling
- [x] C-LOOK Disk Scheduling
