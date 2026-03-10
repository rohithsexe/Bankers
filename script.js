document.addEventListener('DOMContentLoaded', () => {
    const numProcessesInput = document.getElementById('num-processes');
    const numResourcesInput = document.getElementById('num-resources');
    const generateBtn = document.getElementById('generate-tables-btn');
    const calculateBtn = document.getElementById('calculate-btn');
    const dataEntrySection = document.getElementById('data-entry-section');
    const resultsSection = document.getElementById('results-section');
    const requestInputCard = document.getElementById('request-input-card');
    const algorithmModeRadios = document.querySelectorAll('input[name="algorithm-mode"]');

    const loadSampleBtn = document.getElementById('load-sample-btn');

    let mode = 'safety'; // 'safety' or 'request'

    algorithmModeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            mode = e.target.value;
            if (mode === 'request') {
                requestInputCard.classList.remove('hidden');
            } else {
                requestInputCard.classList.add('hidden');
            }
            resultsSection.classList.add('hidden');
        });
    });

    generateBtn.addEventListener('click', () => {
        generateTables();
        dataEntrySection.classList.remove('hidden');
        dataEntrySection.classList.add('animate-fade-in');
        resultsSection.classList.add('hidden');
    });

    loadSampleBtn.addEventListener('click', () => {
        loadSampleData();
        dataEntrySection.classList.remove('hidden');
        dataEntrySection.classList.add('animate-fade-in');
        resultsSection.classList.add('hidden');
    });

    calculateBtn.addEventListener('click', () => {
        runAlgorithm();
    });

    function loadSampleData() {
        numProcessesInput.value = 5;
        numResourcesInput.value = 3;
        
        generateTables();
        
        const sampleAlloc = [
            [0, 1, 0],
            [2, 0, 0],
            [3, 0, 2],
            [2, 1, 1],
            [0, 0, 2]
        ];
        
        const sampleMax = [
            [7, 5, 3],
            [3, 2, 2],
            [9, 0, 2],
            [2, 2, 2],
            [4, 3, 3]
        ];
        
        const sampleAvail = [3, 3, 2];
        
        document.querySelectorAll('.alloc-cell').forEach(inp => {
            inp.value = sampleAlloc[parseInt(inp.dataset.p)][parseInt(inp.dataset.r)];
        });
        
        document.querySelectorAll('.max-cell').forEach(inp => {
            inp.value = sampleMax[parseInt(inp.dataset.p)][parseInt(inp.dataset.r)];
        });
        
        document.querySelectorAll('.avail-cell').forEach(inp => {
            inp.value = sampleAvail[parseInt(inp.dataset.r)];
        });
    }

    function generateTables() {
        const p = parseInt(numProcessesInput.value);
        const r = parseInt(numResourcesInput.value);

        if (p <= 0 || r <= 0) {
            alert('Processes and Resources must be greater than 0.');
            return;
        }

        // Generate Allocation Table
        let allocHTML = '<table><tr><th>Process</th>';
        for (let j = 0; j < r; j++) allocHTML += `<th>R${j}</th>`;
        allocHTML += '</tr>';
        for (let i = 0; i < p; i++) {
            allocHTML += `<tr><td>P${i}</td>`;
            for (let j = 0; j < r; j++) {
                allocHTML += `<td><input type="number" min="0" value="0" class="cell-input alloc-cell" data-p="${i}" data-r="${j}"></td>`;
            }
            allocHTML += '</tr>';
        }
        allocHTML += '</table>';
        document.getElementById('allocation-table-container').innerHTML = allocHTML;

        // Generate Max Table
        let maxHTML = '<table><tr><th>Process</th>';
        for (let j = 0; j < r; j++) maxHTML += `<th>R${j}</th>`;
        maxHTML += '</tr>';
        for (let i = 0; i < p; i++) {
            maxHTML += `<tr><td>P${i}</td>`;
            for (let j = 0; j < r; j++) {
                maxHTML += `<td><input type="number" min="0" value="0" class="cell-input max-cell" data-p="${i}" data-r="${j}"></td>`;
            }
            maxHTML += '</tr>';
        }
        maxHTML += '</table>';
        document.getElementById('max-table-container').innerHTML = maxHTML;

        // Generate Available Vector
        let availHTML = '<div class="vector-container">';
        for (let j = 0; j < r; j++) {
            availHTML += `<div class="vector-item"><label>R${j}</label><input type="number" min="0" value="0" class="cell-input avail-cell" data-r="${j}"></div>`;
        }
        availHTML += '</div>';
        document.getElementById('available-container').innerHTML = availHTML;

        // Generate Request Vector
        document.getElementById('request-process-id').max = p - 1;
        let reqHTML = '<div class="vector-container">';
        for (let j = 0; j < r; j++) {
            reqHTML += `<div class="vector-item"><label>R${j}</label><input type="number" min="0" value="0" class="cell-input req-cell" data-r="${j}"></div>`;
        }
        reqHTML += '</div>';
        document.getElementById('request-container').innerHTML = reqHTML;
    }

    function runAlgorithm() {
        const p = parseInt(numProcessesInput.value);
        const r = parseInt(numResourcesInput.value);

        // Read Allocation Matrix
        const allocation = [];
        for (let i = 0; i < p; i++) {
            allocation.push(new Array(r).fill(0));
        }
        document.querySelectorAll('.alloc-cell').forEach(inp => {
            allocation[parseInt(inp.dataset.p)][parseInt(inp.dataset.r)] = parseInt(inp.value) || 0;
        });

        // Read Max Matrix
        const max = [];
        for (let i = 0; i < p; i++) {
            max.push(new Array(r).fill(0));
        }
        document.querySelectorAll('.max-cell').forEach(inp => {
            max[parseInt(inp.dataset.p)][parseInt(inp.dataset.r)] = parseInt(inp.value) || 0;
        });

        // Calculate Need Matrix
        const need = [];
        let needValid = true;
        for (let i = 0; i < p; i++) {
            const needRow = [];
            for (let j = 0; j < r; j++) {
                const val = max[i][j] - allocation[i][j];
                if (val < 0) needValid = false;
                needRow.push(val);
            }
            need.push(needRow);
        }

        if (!needValid) {
            showResult(false, 'Error in Inputs', 'Allocation cannot exceed Max resource required for any process.');
            return;
        }

        // Read Available Vector
        const available = new Array(r).fill(0);
        document.querySelectorAll('.avail-cell').forEach(inp => {
            available[parseInt(inp.dataset.r)] = parseInt(inp.value) || 0;
        });

        if (mode === 'safety') {
            const { isSafe, safeSequence, logs } = safetyAlgorithm(p, r, allocation, need, available);
            if (isSafe) {
                showResult(true, 'System is in a SAFE state.', logs, safeSequence);
            } else {
                showResult(false, 'System is in an UNSAFE state (Deadlock may occur).', logs);
            }
        } else if (mode === 'request') {
            const reqPid = parseInt(document.getElementById('request-process-id').value);
            const request = new Array(r).fill(0);
            document.querySelectorAll('.req-cell').forEach(inp => {
                request[parseInt(inp.dataset.r)] = parseInt(inp.value) || 0;
            });

            // Step 1: Check if Request <= Need
            for (let j = 0; j < r; j++) {
                if (request[j] > need[reqPid][j]) {
                    showResult(false, 'Request Denied', `Process P${reqPid} requested more than its maximum need.`);
                    return;
                }
            }

            // Step 2: Check if Request <= Available
            for (let j = 0; j < r; j++) {
                if (request[j] > available[j]) {
                    showResult(false, 'Request Denied (Wait)', `Process P${reqPid} must wait, resources not available.`);
                    return;
                }
            }

            // Step 3: Pretend allocation
            const tempAlloc = allocation.map(row => [...row]);
            const tempNeed = need.map(row => [...row]);
            const tempAvail = [...available];

            for (let j = 0; j < r; j++) {
                tempAvail[j] -= request[j];
                tempAlloc[reqPid][j] += request[j];
                tempNeed[reqPid][j] -= request[j];
            }

            // Step 4: Run safety algorithm on temp state
            const { isSafe, safeSequence, logs } = safetyAlgorithm(p, r, tempAlloc, tempNeed, tempAvail);

            let message = `Request [${request.join(', ')}] by P${reqPid}:<br><br>`;
            if (isSafe) {
                showResult(true, 'Request Granted! System remains in a SAFE state.', message + logs, safeSequence);
            } else {
                showResult(false, 'Request Denied! System would enter an UNSAFE state.', message + logs);
            }
        }
    }

    function safetyAlgorithm(p, r, allocation, need, available) {
        const finish = new Array(p).fill(false);
        const work = [...available];
        const safeSequence = [];
        let logs = '<strong>Need Matrix:</strong><br>';
        
        need.forEach((row, idx) => { logs += `P${idx}: [${row.join(', ')}]<br>`; });
        logs += '<br><strong>Execution Steps:</strong><br>';

        let count = 0;
        let pFlag = true;

        while (count < p && pFlag) {
            pFlag = false;
            for (let i = 0; i < p; i++) {
                if (!finish[i]) {
                    let canAllocate = true;
                    for (let j = 0; j < r; j++) {
                        if (need[i][j] > work[j]) {
                            canAllocate = false;
                            break;
                        }
                    }

                    if (canAllocate) {
                        logs += `✓ P${i} can finish. Need [${need[i].join(', ')}] &le; Work [${work.join(', ')}].<br>`;
                        for (let j = 0; j < r; j++) {
                            work[j] += allocation[i][j];
                        }
                        logs += `  New Work (Available): [${work.join(', ')}]<br><br>`;
                        finish[i] = true;
                        safeSequence.push(`P${i}`);
                        count++;
                        pFlag = true;
                    }
                }
            }
        }

        return {
            isSafe: count === p,
            safeSequence: safeSequence,
            logs: logs
        };
    }

    function showResult(isSuccess, title, details, sequence = null) {
        resultsSection.classList.remove('hidden');
        resultsSection.classList.add('animate-fade-in');
        resultsSection.scrollIntoView({ behavior: 'smooth' });

        const statusEl = document.getElementById('result-status');
        const detailsEl = document.getElementById('result-details');

        statusEl.className = isSuccess ? 'status-safe' : 'status-unsafe';
        statusEl.innerHTML = title;

        let detailsHTML = '';
        if (sequence) {
            detailsHTML += `<div class="sequence-box">Safe Sequence: ${sequence.join(' &rarr; ')}</div><br>`;
        }
        detailsHTML += details;
        detailsEl.innerHTML = detailsHTML;
    }
});
