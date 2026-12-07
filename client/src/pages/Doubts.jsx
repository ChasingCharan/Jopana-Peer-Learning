import { useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useApi } from "../hooks/useApi.js";
import DoubtCard from "../components/DoubtCard.jsx";
import ReadingLanguageSelector from "../components/ReadingLanguageSelector.jsx";

export default function Doubts() {
  const [params, setParams] = useSearchParams();
  const courseId = params.get("courseId") || "";
  const courses = useApi(() => api.getCourses());
  const doubts = useApi(() => api.listDoubts({ courseId }), [courseId]);
  return (
    <div className="stack">
      <div className="row-between">
        <h1>Cohort doubts</h1>
        <div className="row">
          <ReadingLanguageSelector />
          <select aria-label="Course" value={courseId} onChange={(e) => setParams(e.target.value ? { courseId: e.target.value } : {})}>
            <option value="">All courses</option>
            {(courses.data ?? []).map((c) => <option key={c.cohortCourseId} value={c.id}>{c.title}</option>)}
          </select>
        </div>
      </div>
      <p className="muted small">You only see doubts from your cohort, on videos you have reached.</p>
      {doubts.loading && <p className="muted">Loading…</p>}
      {doubts.error && <p className="error">{doubts.error}</p>}
      {doubts.data?.map((d) => <DoubtCard key={d.id} d={d} />)}
      {doubts.data?.length === 0 && <p className="muted">No doubts here yet.</p>}
    </div>
  );
}
