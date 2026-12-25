import { useEffect, useState } from 'react';
import CodeRunner from './components/CodeRunner';
import { getCompanies, getHealth, getProblem, getProblems, getTopics } from './services/api';
import './styles/app.css';

const emptyFilters = {
    search: '',
    companyId: '',
    difficulty: '',
    topic: '',
    sortBy: 'title',
    order: 'asc'
};

// The main page connects catalogue controls, details, and the C++ runner.
export default function App() {
    const [filters, setFilters] = useState(emptyFilters);
    const [companies, setCompanies] = useState([]);
    const [topics, setTopics] = useState([]);
    const [problems, setProblems] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [selectedProblem, setSelectedProblem] = useState(null);
    const [page, setPage] = useState(1);
    const [isLoading, setIsLoading] = useState(true);
    const [pageError, setPageError] = useState('');
    const [apiStatus, setApiStatus] = useState('Checking backend…');

    // Load filter options and show whether the backend/database are reachable.
    useEffect(() => {
        async function loadPageOptions() {
            try {
                const [companyRows, topicRows, health] = await Promise.all([
                    getCompanies(),
                    getTopics(),
                    getHealth()
                ]);
                setCompanies(companyRows);
                setTopics(topicRows);
                setApiStatus(`Backend connected · database ${health.database}`);
            } catch (error) {
                setApiStatus('Backend unavailable');
                setPageError(error.message);
            }
        }
        loadPageOptions();
    }, []);

    // Reload the visible page whenever a filter or page number changes.
    useEffect(() => {
        async function loadProblems() {
            setIsLoading(true);
            setPageError('');
            try {
                const result = await getProblems(filters, page);
                setProblems(result.data);
                setPagination(result.pagination);
            } catch (error) {
                setPageError(error.message);
            } finally {
                setIsLoading(false);
            }
        }
        loadProblems();
    }, [filters, page]);

    function updateFilter(event) {
        const { name, value } = event.target;
        setFilters(current => ({ ...current, [name]: value }));
        setPage(1);
        setSelectedProblem(null);
    }

    async function openProblem(problemId) {
        setPageError('');
        try {
            const problem = await getProblem(problemId);
            setSelectedProblem(problem);
        } catch (error) {
            setPageError(error.message);
        }
    }

    function clearFilters() {
        setFilters(emptyFilters);
        setPage(1);
        setSelectedProblem(null);
    }

    return (
        <main className="app-shell">
            <header className="topbar">
                <a className="brand" href="#top" aria-label="AnandCode home">
                    <span className="brand-mark">A</span>
                    <span>Anand<span className="brand-light">Code</span></span>
                </a>
                <span className="connection-status"><span className="status-dot" />{apiStatus}</span>
            </header>

            <section className="hero" id="top">
                <div>
                    <p className="eyebrow">PRACTICE WITH PURPOSE</p>
                    <h1>Your next interview<br /><span>starts here.</span></h1>
                    <p className="hero-copy">Explore company questions, understand the problem, and test your C++ solution.</p>
                </div>
                <div className="hero-stat"><strong>{pagination?.totalItems ?? '—'}</strong><span>problems in view</span></div>
            </section>

            <section className="catalogue-section">
                <div className="section-heading catalogue-heading">
                    <div><p className="eyebrow">THE CATALOGUE</p><h2>Find a problem</h2></div>
                    <button className="text-button" onClick={clearFilters}>Clear filters</button>
                </div>

                <div className="filters panel">
                    <label className="search-field">
                        <span>Search title</span>
                        <input name="search" value={filters.search} onChange={updateFilter} placeholder="Try ‘Two Sum’" />
                    </label>
                    <label><span>Company</span>
                        <select name="companyId" value={filters.companyId} onChange={updateFilter}>
                            <option value="">All companies</option>
                            {companies.map(company => <option key={company.id} value={company.id}>{company.name}</option>)}
                        </select>
                    </label>
                    <label><span>Difficulty</span>
                        <select name="difficulty" value={filters.difficulty} onChange={updateFilter}>
                            <option value="">All levels</option><option>EASY</option><option>MEDIUM</option><option>HARD</option>
                        </select>
                    </label>
                    <label><span>Topic</span>
                        <select name="topic" value={filters.topic} onChange={updateFilter}>
                            <option value="">All topics</option>
                            {topics.map(topic => <option key={topic} value={topic}>{topic}</option>)}
                        </select>
                    </label>
                    <label><span>Sort by</span>
                        <select name="sortBy" value={filters.sortBy} onChange={updateFilter}>
                            <option value="title">Title</option><option value="difficulty">Difficulty</option>
                            <option value="acceptanceRate">Acceptance rate</option><option value="frequency">Frequency</option>
                        </select>
                    </label>
                    <label><span>Order</span>
                        <select name="order" value={filters.order} onChange={updateFilter}>
                            <option value="asc">Ascending</option><option value="desc">Descending</option>
                        </select>
                    </label>
                </div>

                {pageError && <div className="notice error-message">{pageError}</div>}

                <div className="catalogue-layout">
                    <div className="problem-list panel">
                        <div className="list-caption"><span>PROBLEM</span><span>LEVEL</span></div>
                        {isLoading ? <p className="empty-state">Loading problems…</p> : problems.length === 0 ?
                            <p className="empty-state">No problems match these filters.</p> : problems.map(problem => (
                                <button className={`problem-row ${selectedProblem?.id === problem.id ? 'selected' : ''}`}
                                    key={problem.id} onClick={() => openProblem(problem.id)}>
                                    <span className="problem-title"><strong>{problem.title}</strong>
                                        <small>{problem.topics?.slice(0, 3).join(' · ') || 'No topics listed'}</small>
                                    </span>
                                    <span className={`difficulty ${problem.difficulty?.toLowerCase()}`}>{problem.difficulty}</span>
                                </button>
                            ))}
                        {pagination && <div className="pagination-controls">
                            <button className="secondary-button" disabled={page <= 1 || isLoading} onClick={() => setPage(page - 1)}>Previous</button>
                            <span>Page {pagination.page} of {Math.max(1, pagination.totalPages)}</span>
                            <button className="secondary-button" disabled={page >= pagination.totalPages || isLoading} onClick={() => setPage(page + 1)}>Next</button>
                        </div>}
                    </div>

                    <ProblemDetails problem={selectedProblem} />
                </div>
            </section>

            <CodeRunner />
            <footer>Built for curious minds and future engineers.</footer>
        </main>
    );
}

// Shows the full database problem description fetched when a row is selected.
function ProblemDetails({ problem }) {
    if (!problem) {
        return <aside className="panel details-panel details-empty">
            <div className="empty-icon">↖</div><p className="eyebrow">PROBLEM DETAILS</p>
            <h3>Choose a challenge</h3><p>Select a problem to see its statement and company information.</p>
        </aside>;
    }

    return <aside className="panel details-panel">
        <p className="eyebrow">PROBLEM DETAILS · #{problem.id}</p>
        <h2>{problem.title}</h2>
        <span className={`difficulty ${problem.difficulty?.toLowerCase()}`}>{problem.difficulty}</span>
        <div className="topic-tags">{problem.topics?.map(topic => <span key={topic}>{topic}</span>)}</div>
        <h3>Problem description</h3>
        <p className="problem-description">{problem.description || 'Description has not been imported for this problem yet.'}</p>
        {problem.companies?.length > 0 && <><h3>Companies</h3><p>{problem.companies.map(company => company.name).join(', ')}</p></>}
        {problem.link && <a className="external-link" href={problem.link} target="_blank" rel="noreferrer">Open original problem ↗</a>}
    </aside>;
}
