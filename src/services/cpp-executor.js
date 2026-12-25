// Small helpers for compiling and running submitted C++ code locally.
const { execFile } = require('child_process');
const fs = require('fs/promises');
const path = require('path');
const os = require('os');

// Run a child process, send text to stdin, and resolve with output/error details.
function runProcess(command, args, input, timeout, cwd) {
    return new Promise((resolve) => {
        const child = execFile(command, args, {
            timeout,
            cwd,
            maxBuffer: 1024 * 1024
        }, (error, stdout, stderr) => {
            resolve({ stdout, stderr, error });
        });

        // A child can close stdin early; ignore that stream error and finish input.
        child.stdin.on('error', () => {});
        child.stdin.end(input);
    });
}

// Compile the source, run it with optional input, and return a status object.
async function executeCpp(sourceCode, input = '', timeout = 2000) {
    // Every run gets its own temporary folder so files do not collide.
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'anandcode-'));
    const sourceFile = path.join(directory, 'solution.cpp');
    const executableFile = path.join(directory, 'solution.exe');

    try {
        // Save the submitted text as a C++ source file.
        await fs.writeFile(sourceFile, sourceCode);

        // Compile first. A compile failure returns early with compiler details.
        const compilation = await runProcess(
            'g++',
            [sourceFile, '-o', executableFile],
            '',
            30000,
            directory
        );

        if (compilation.error) {
            return {
                status: 'COMPILATION_ERROR',
                stderr: compilation.stderr || compilation.error.message
            };
        }

        // Run the compiled program and measure its wall-clock duration.
        const startTime = performance.now();
        const result = await runProcess(executableFile, [], input, timeout, directory);
        const executionTime = performance.now() - startTime;

        // Translate Node's process error into a simple API status string.
        let status = 'SUCCESS';
        if (result.error) {
            if (result.error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
                status = 'OUTPUT_LIMIT_EXCEEDED';
            } else if (result.error.killed) {
                status = 'TIME_LIMIT_EXCEEDED';
            } else {
                status = 'RUNTIME_ERROR';
            }
        }

        return {
            status,
            stdout: result.stdout,
            stderr: result.stderr,
            executionTime
        };
    } finally {
        // Always remove temporary source and executable files, even after failure.
        await fs.rm(directory, { recursive: true, force: true });
    }
}

module.exports = executeCpp;
