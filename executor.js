const { execFile } = require('child_process');
const fs = require('fs/promises');
const path = require('path');
const os = require('os');

function runProcess(command, args, input, timeout, cwd) {
    return new Promise((resolve) => {

        const child = execFile(command, args, {
            timeout,
            cwd,
            maxBuffer: 1024 * 1024
        }, (error, stdout, stderr) => {
            resolve({
                stdout,
                stderr,
                error
            });
        });

        child.stdin.on('error', () => {});
        child.stdin.end(input);
    });
}

async function executeCpp(sourceCode, input = '', timeout = 2000) {

    const dir = await fs.mkdtemp(
        path.join(os.tmpdir(), 'anandcode-')
    );

    const source = path.join(dir, 'solution.cpp');
    const executable = path.join(dir, 'solution.exe');

    try {
        // Write submitted C++ code
        await fs.writeFile(source, sourceCode);

        // Compile the program
        const compilation = await runProcess(
            'g++',
            [source, '-o', executable],
            '',
            30000,
            dir
        );

        if (compilation.error) {
            return {
                status: 'COMPILATION_ERROR',
                stderr: compilation.stderr || compilation.error.message
            };
        }

        // Execute the compiled program
        const start = performance.now();

        const result = await runProcess(
            executable,
            [],
            input,
            timeout,
            dir
        );

        const executionTime = performance.now() - start;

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
        // Remove temporary source and executable files
        await fs.rm(dir, {
            recursive: true,
            force: true
        });
    }
}

module.exports = executeCpp;