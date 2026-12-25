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

        if (child.stdin) {
            child.stdin.on('error', () => {});
            child.stdin.end(input);
        }
    });
}

async function cleanupCpp(program) {
    await fs.rm(program.dir, {
        recursive: true,
        force: true
    });
}

async function compileCpp(sourceCode) {
    const dir = await fs.mkdtemp(
        path.join(os.tmpdir(), 'anandcode-')
    );

    const source = path.join(dir, 'solution.cpp');
    const executable = path.join(dir, 'solution.exe');

    try {
        await fs.writeFile(source, sourceCode);

        const compilation = await runProcess(
            'g++',
            [source, '-std=c++17', '-o', executable],
            '',
            30000,
            dir
        );

        if (compilation.error) {
            await cleanupCpp({ dir });

            return {
                status: 'COMPILATION_ERROR',
                stderr: compilation.stderr || compilation.error.message
            };
        }

        return {
            status: 'SUCCESS',
            dir,
            executable
        };

    } catch (err) {
        await cleanupCpp({ dir });
        throw err;
    }
}

async function runCompiledCpp(program, input = '', timeout = 2000) {
    const start = performance.now();

    const result = await runProcess(
        program.executable,
        [],
        input,
        timeout,
        program.dir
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
}

async function executeCpp(sourceCode, input = '', timeout = 2000) {
    const program = await compileCpp(sourceCode);

    if (program.status !== 'SUCCESS') {
        return program;
    }

    try {
        return await runCompiledCpp(program, input, timeout);
    } finally {
        await cleanupCpp(program);
    }
}

// Keep the existing /execute API and add functions for the judge.
module.exports = executeCpp;
module.exports.compileCpp = compileCpp;
module.exports.runCompiledCpp = runCompiledCpp;
module.exports.cleanupCpp = cleanupCpp;
