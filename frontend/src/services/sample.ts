export const SAMPLE_NAME = 'DEMO sample - Operating Systems.txt';
export const SAMPLE_TEXT = `A process is a program in execution that owns memory and other resources. The operating system keeps track of every process using a process control block.

Scheduling decides which process runs on the processor next. Scheduling algorithms include first come first served, round robin and priority scheduling. Round robin gives each process a fixed time slice, which keeps scheduling fair for interactive systems.

Deadlock is a state where a set of processes wait forever for resources held by each other. Deadlock requires four conditions: mutual exclusion, hold and wait, no preemption and circular wait. Deadlock prevention removes one of these conditions, while deadlock detection builds a resource allocation graph and looks for cycles.

Paging divides memory into fixed size frames and divides each process into pages of the same size. Paging avoids external fragmentation because any free frame can hold any page. A page table maps each page to a frame, and the memory management unit performs this translation on every access.

Thrashing happens when a system spends more time swapping pages than executing processes. Thrashing is caused by too many active processes competing for too little memory, and the working set model helps prevent it.

A semaphore is a synchronization variable used to control access to shared resources. A counting semaphore allows several processes to enter a section, while a binary semaphore works like a lock. Incorrect use of a semaphore can itself cause deadlock.`;
