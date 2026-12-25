import { useState } from 'react';
import { runCode } from '../services/api';

const starterCode = `#include <iostream>
using namespace std;

int main() {
    int first, second;
    cin >> first >> second;
    cout << first + second;
    return 0;
}`;

// A small custom-input runner for the backend's POST /execute endpoint.
export default function CodeRunner() {
    const [code, setCode] = useState(starterCode);
    const [input, setInput] = useState('10 20');
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [isRunning, setIsRunning] = useState(false);

    async function handleRun() {
        setIsRunning(true);
        setError('');
        setResult(null);

        try {
            const response = await runCode(code, input);
            setResult(response);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setIsRunning(false);
        }
    }

    return (
        <section className="panel code-panel">
            <div className="section-heading">
                <div>
                    <p className="eyebrow">TRY YOUR CODE</p>
                    <h2>C++ runner</h2>
                </div>
                <button className="primary-button" onClick={handleRun} disabled={isRunning}>
                    {isRunning ? 'Running…' : 'Run code'}
                </button>
            </div>

            <label htmlFor="source-code">C++ source</label>
            <textarea id="source-code" className="code-input" value={code}
                onChange={event => setCode(event.target.value)} spellCheck="false" />

            <label htmlFor="program-input">Standard input</label>
            <textarea id="program-input" className="small-code-input" value={input}
                onChange={event => setInput(event.target.value)} spellCheck="false" />

            {error && <p className="error-message">{error}</p>}
            {result && (
                <div className="execution-result">
                    <strong>{result.status}</strong>
                    {result.executionTimeMs !== undefined &&
                        <span>{Number(result.executionTimeMs).toFixed(2)} ms</span>}
                    <label>Output</label>
                    <pre>{result.stdout || '(no output)'}</pre>
                    {result.stderr && <><label>Compiler/runtime message</label><pre>{result.stderr}</pre></>}
                </div>
            )}
        </section>
    );
}
