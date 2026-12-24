import { useContext, useState } from 'react';
import CoachCard from './CoachCard';
import { CoachContext } from './CoachContext';
import Profile from './Profile';
import Spark from '@mui/icons-material/AutoAwesome';
import { Link } from 'react-router-dom';
import styles from './Dashboard.module.css';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CircularProgress from '@mui/material/CircularProgress';
import { AuthContext } from '../../utils/AuthContext';
import WithAuthHOC from '../../utils/HOC/withAuthHOC';
import axios from '../../utils/axios';

const Dashboard = () => {
  const { userInfo } = useContext(AuthContext);

  const { setScanId } = useContext(CoachContext);
  const [file, setFile] = useState(null);
  const [jobDesc, setJobDesc] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      e.target.value = '';
      setFile(null);
      if (selected.type !== 'application/pdf' || !selected.name.toLowerCase().endsWith('.pdf')) {
        setErrorMsg('Only PDF files are allowed!');
        return;
      }
      if (selected.size > 5 * 1024 * 1024) {
        setErrorMsg('File size must be under 5MB!');
        return;
      }
      setErrorMsg('');
      setFile(selected);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
  };

  const handleAnalyze = async () => {
    setErrorMsg('');

    if (!file) {
      setErrorMsg('Please upload a PDF resume before analyzing.');
      return;
    }

    if (!jobDesc || jobDesc.trim().length < 15) {
      setErrorMsg('Please paste the target Job Description (minimum 15 characters).');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('resume', file);
      formData.append('job_desc', jobDesc);

      const res = await axios.post('/api/resume/addResume', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data && res.data.data) {
        setResult(res.data.data);
        setScanId(res.data.data._id);
        requestAnimationFrame(() => document.getElementById('analysis')?.scrollIntoView({ block: 'start' }));
      } else {
        throw new Error('Invalid response structure from server');
      }
    } catch (err) {
      console.error('Analysis error:', err);
      const serverMsg = err.response?.data?.error || err.response?.data?.message || err.message;
      setErrorMsg(`Analysis failed: ${serverMsg}`);
    } finally {
      setLoading(false);
    }
  };

  return <main className={styles.board}>
    <div className={styles.wrap}>
      <header><div><h1>Welcome back, {userInfo?.name?.split(' ')[0] || 'there'}!</h1>
        <p>See how your resume fits your next role.</p></div>
        <Link to="/history">Scan history →</Link>
      </header>
      <div className={styles.grid}>
        <div>
          <section>
            <h2>New resume scan</h2>
            <label className={styles.title} htmlFor="cv">1. Your resume</label>
            <label className={styles.drop}>
              <input id="cv" type="file" disabled={loading} accept="application/pdf,.pdf" onChange={handleFileChange}/>
              <CloudUploadIcon fontSize="large"/>
              <strong>{file ? file.name : 'Choose a PDF to upload'}</strong>
              <small>{file ? 'Click to replace' : 'Text-based PDF · Up to 5 MB'}</small>
            </label>
            {file && <button className={styles.link} disabled={loading} onClick={handleRemoveFile}>Remove file</button>}
            <label className={styles.title} htmlFor="jd">2. Job description</label>
            <textarea id="jd" disabled={loading} value={jobDesc} onChange={e => setJobDesc(e.target.value)}
              placeholder="Paste the role, responsibilities and required skills here…" />
            {errorMsg && <p role="alert">{errorMsg}</p>}
            <button className={styles.action} disabled={loading} onClick={handleAnalyze}>
              {loading ? <><CircularProgress size={19} color="inherit"/> Analyzing…</> : <><Spark fontSize="small"/> Analyze resume</>}
            </button>
          </section>
          {result && <section id="analysis" aria-live="polite">
            <h2>Scan results</h2><p>{result.resume_name}</p>
            <div className={styles.metrics}><b>{result.score}% match</b><b>{result.atsScore}% ATS</b></div>
            <p>{result.feedback}</p>
            {Object.entries({skillsMatched:'Matched skills',skillsMissing:'Missing keywords',strengths:'Strengths',improvements:'Suggested edits'}).map(([key,title]) =>
              result[key]?.length > 0 && <div key={key}><h3>{title}</h3><ul>{result[key].map((item,i) => <li key={i}>{item}</li>)}</ul></div>)}
          </section>}
        </div>
        <aside>
          <Profile user={userInfo}/>
          <CoachCard/>
        </aside>
      </div>
    </div>
  </main>;
};
export default WithAuthHOC(Dashboard);
