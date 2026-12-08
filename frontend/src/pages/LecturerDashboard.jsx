import { useMemo, useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RefreshCw, ChevronRight, Search } from 'lucide-react';
import { ChartBar, FolderOpen, UsersThree, WarningCircle } from '@phosphor-icons/react';
import AppShell from '../components/layout/AppShell';
import ChangePasswordModal from '../components/student/ChangePasswordModal';
import DashboardSection from '../components/lecturer/DashboardSection';
import OverviewPanel from '../components/lecturer/OverviewPanel';
import OverviewDetailDialog from '../components/lecturer/OverviewDetailDialog';
import ReportsPage from './Reports';
import FeedbackInbox from './FeedbackInbox';
import SubmissionTable from '../components/lecturer/SubmissionTable';
import GradeOverviewTable from '../components/lecturer/GradeOverviewTable';
import RankingBoard from '../components/ranking/RankingBoard';
import GradeOverviewSubmissionHistory from '../components/lecturer/GradeOverviewSubmissionHistory';
import ExportMenu from '../components/lecturer/ExportMenu';
import LecturerSubmissionDrawer from '../components/lecturer/LecturerSubmissionDrawer';
import LabAttemptHistoryDrawer from '../components/lecturer/LabAttemptHistoryDrawer';
import PlagiarismInvestigationDrawer from '../components/lecturer/PlagiarismInvestigationDrawer';
import GradeDistributionChart from '../components/lecturer/GradeDistributionChart';
import KpiTickBar from '../components/ui/KpiTickBar';
import BulkGradingPanel from '../components/lecturer/BulkGradingPanel';
import { exportGradeOverview, exportRosterRows } from '../components/lecturer/exportRoster';
import { pillarExportFields } from '../components/lecturer/pillarScoreColumns';
import PlagiarismDangerMark, { labHasPlagiarism } from '../components/lecturer/PlagiarismDangerMark';
import UserManagement from './UserManagement';
import SolutionManagement from './SolutionManagement';
import TermManagement from './TermManagement';
import BlitzQuestionBank from './BlitzQuestionBank';
import HolidayManagement from './HolidayManagement';
import GachaManagement from './GachaManagement';
import { formatNumber, formatPercent, formatText, hasItems } from '../utils/formatters';
import { formatGradeOverviewSortParam, sortRows, toggleSortState } from '../utils/sort';
import { hasRole, LECTURER_NAV_TO_ROUTE, LECTURER_ROUTE_TO_NAV, ROUTES } from '../utils/authRoutes';
import { awaitStudentAreaAfterLogin } from '../utils/studentAreaGate';
import { apiFetch } from '../utils/apiFetch';
import { authHeaders } from '../utils/authHeaders';
import { friendlyLoadErrorFromResponse, toFriendlyError } from '../utils/apiError';
import {
  getOrFetchLecturerBootstrap,
  invalidateLecturerBootstrap,
} from '../utils/lecturerBootstrapStore';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8002';
const ROSTER_PAGE_SIZE = 10;
const GRADE_OVERVIEW_PAGE_SIZE = 12;
const HISTORY_PAGE_SIZE = 12;
const GRADE_OVERVIEW_EXPORT_PAGE_SIZE = 100;
const EMPTY_OVERVIEW = {
  totalStudents: 0,
  totalLabs: 0,
  averageScore: null,
  atRiskStudents: 0,
  recentSubmissions: [],
  activeStudents: 0,
  students: [],
  labs: [],
  scoreRows: [],
};

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-foreground-secondary">Loading data...</p>
      </div>
    </div>
  );
}

function tabClass(active) {
  return `px-3 py-2 text-sm rounded-t-md whitespace-nowrap ${
    active
      ? 'border-b-2 border-primary font-semibold text-primary'
      : 'text-foreground-secondary hover:bg-primary-light dark:text-foreground-muted dark:hover:bg-primary-light'
  }`;
}

async function fetchAllLabSubmissions(labId, sort = 'studentName,asc') {
  const sortQuery = sort ? `?sort=${encodeURIComponent(sort)}` : '';
  const response = await apiFetch(`${API_BASE}/api/labs/${labId}/submissions/export${sortQuery}`, {
    headers: authHeaders(),
  });
  if (!response.ok) return [];
  return response.json();
}

async function fetchAllGradeOverview(sort = 'studentName,asc') {
  let page = 0;
  let totalPages = 1;
  let labs = [];
  const students = [];
  const sortQuery = sort ? `&sort=${encodeURIComponent(sort)}` : '';

  while (page < totalPages) {
    const response = await apiFetch(
      `${API_BASE}/api/lecturer/grade-overview?page=${page}&size=${GRADE_OVERVIEW_EXPORT_PAGE_SIZE}${sortQuery}`,
      { headers: authHeaders() },
    );
    if (!response.ok) {
      return { labs: [], students: [] };
    }
    const data = await response.json();
    if (page === 0) {
      labs = data.labs ?? [];
    }
    students.push(...(data.content ?? []));
    totalPages = Math.max(data.totalPages ?? 1, 1);
    page += 1;
  }

  return { labs, students };
}

export default function LecturerDashboard({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const activeNav = LECTURER_ROUTE_TO_NAV[location.pathname] || 'dashboard';
  const [showProfile, setShowProfile] = useState(false);

  const [labs, setLabs] = useState([]);
  const [selectedLabId, setSelectedLabId] = useState(null);
  const [overview, setOverview] = useState(EMPTY_OVERVIEW);
  const [submissions, setSubmissions] = useState([]);
  const [labStatistics, setLabStatistics] = useState(null);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 0,
    size: ROSTER_PAGE_SIZE,
    totalPages: 0,
  });
  const [challengeSubmissions, setChallengeSubmissions] = useState([]);
  const [challengePagination, setChallengePagination] = useState({
    total: 0,
    page: 0,
    size: ROSTER_PAGE_SIZE,
    totalPages: 0,
  });
  const [selectedRosterStudent, setSelectedRosterStudent] = useState(null);
  const [rosterSort, setRosterSort] = useState({ field: 'studentName', direction: 'asc' });
  const [rosterSearchInput, setRosterSearchInput] = useState('');
  const [rosterSearch, setRosterSearch] = useState('');
  const [selectedChallengeStudent, setSelectedChallengeStudent] = useState(null);
  const [showAttemptHistory, setShowAttemptHistory] = useState(false);
  const [showChallengeDrawer, setShowChallengeDrawer] = useState(false);
  const [showPlagiarismInvestigation, setShowPlagiarismInvestigation] = useState(false);
  const [plagiarismStudent, setPlagiarismStudent] = useState(null);

  const [loadingLabs, setLoadingLabs] = useState(false);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [loadingChallengeSubmissions, setLoadingChallengeSubmissions] = useState(false);
  const [loadingStatistics, setLoadingStatistics] = useState(false);
  const [labsError, setLabsError] = useState(null);
  const [overviewError, setOverviewError] = useState(null);
  const [submissionsError, setSubmissionsError] = useState(null);
  const [challengeSubmissionsError, setChallengeSubmissionsError] = useState(null);
  const [statisticsError, setStatisticsError] = useState(null);
  const [gradeOverview, setGradeOverview] = useState({ labs: [], content: [] });
  const [gradeOverviewPagination, setGradeOverviewPagination] = useState({
    total: 0,
    page: 0,
    size: GRADE_OVERVIEW_PAGE_SIZE,
    totalPages: 0,
  });
  const [loadingGradeOverview, setLoadingGradeOverview] = useState(false);
  const [gradeOverviewError, setGradeOverviewError] = useState(null);
  const [selectedGradeStudent, setSelectedGradeStudent] = useState(null);
  const [gradeStudentHistory, setGradeStudentHistory] = useState([]);
  const [loadingGradeStudentHistory, setLoadingGradeStudentHistory] = useState(false);
  const [gradeStudentHistoryError, setGradeStudentHistoryError] = useState(null);
  const [historyLabFilter, setHistoryLabFilter] = useState('All Labs');
  const [historySort, setHistorySort] = useState({ field: 'submittedAt', direction: 'desc' });
  const [historyPage, setHistoryPage] = useState(0);
  const [gradeOverviewSort, setGradeOverviewSort] = useState({ field: 'studentName', direction: 'asc' });
  const [gradeOverviewSearchInput, setGradeOverviewSearchInput] = useState('');
  const [gradeOverviewSearch, setGradeOverviewSearch] = useState('');
  const [flaggedLabIds, setFlaggedLabIds] = useState(() => new Set());
  const [flaggedLabsByStudentId, setFlaggedLabsByStudentId] = useState({});
  const [overlapByStudentAndLab, setOverlapByStudentAndLab] = useState({});
  const [rolesByStudentAndLab, setRolesByStudentAndLab] = useState({});
  const [challengeSort, setChallengeSort] = useState({ field: 'studentName', direction: 'asc' });
  const [challenges, setChallenges] = useState([]);
  const [challengesLabId, setChallengesLabId] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [overviewDetail, setOverviewDetail] = useState(null);
  const [rankingBoard, setRankingBoard] = useState({ weekStart: null, weekEnd: null, rows: [] });
  const [loadingRanking, setLoadingRanking] = useState(false);
  const [rankingError, setRankingError] = useState(null);

  const clearLabDetailState = useCallback(() => {
    setSelectedLabId(null);
    setSubmissions([]);
    setLabStatistics(null);
    setChallenges([]);
    setChallengesLabId(null);
    setChallengeSubmissions([]);
    setPagination((prev) => ({ ...prev, total: 0, totalPages: 0, page: 0 }));
    setChallengePagination((prev) => ({ ...prev, total: 0, totalPages: 0, page: 0 }));
    setSubmissionsError(null);
    setStatisticsError(null);
    setChallengeSubmissionsError(null);
    setActiveTab('overview');
  }, []);

  const fetchLabs = useCallback(async () => {
    setLoadingLabs(true);
    setLabsError(null);
    try {
      const response = await apiFetch(`${API_BASE}/api/labs/list`, { headers: authHeaders() });
      if (!response.ok) {
        setLabs([]);
        clearLabDetailState();
        setLabsError(await friendlyLoadErrorFromResponse(response));
        return;
      }
      const data = await response.json();
      const nextLabs = Array.isArray(data) ? data : [];
      setLabs(nextLabs);
      if (nextLabs.length === 0) {
        clearLabDetailState();
        return;
      }
      setSelectedLabId((current) => {
        const stillVisible = current && nextLabs.some((lab) => String(lab.id) === String(current));
        return stillVisible ? current : nextLabs[0].id;
      });
    } catch (err) {
      setLabs([]);
      clearLabDetailState();
      setLabsError(toFriendlyError(err, 'read'));
    } finally {
      setLoadingLabs(false);
    }
  }, [clearLabDetailState]);

  const fetchPlagiarismFlags = useCallback(async () => {
    try {
      const response = await apiFetch(`${API_BASE}/api/lecturer/plagiarism/flags`, { headers: authHeaders() });
      if (!response.ok) {
        setFlaggedLabIds(new Set());
        setFlaggedLabsByStudentId({});
        setOverlapByStudentAndLab({});
        setRolesByStudentAndLab({});
        return;
      }
      const data = await response.json();
      setFlaggedLabIds(new Set((data.flaggedLabIds ?? []).map((id) => String(id))));
      const byStudent = {};
      Object.entries(data.flaggedLabsByStudentId ?? {}).forEach(([studentId, labIds]) => {
        byStudent[studentId] = labIds ?? [];
      });
      setFlaggedLabsByStudentId(byStudent);
      const overlap = {};
      Object.entries(data.overlapByStudentAndLab ?? {}).forEach(([studentId, byLab]) => {
        const labs = {};
        Object.entries(byLab ?? {}).forEach(([labId, similarity]) => {
          labs[labId] = similarity;
        });
        overlap[studentId] = labs;
      });
      setOverlapByStudentAndLab(overlap);
      const roles = {};
      Object.entries(data.rolesByStudentAndLab ?? {}).forEach(([studentId, byLab]) => {
        const labs = {};
        Object.entries(byLab ?? {}).forEach(([labId, role]) => {
          labs[labId] = role;
        });
        roles[studentId] = labs;
      });
      setRolesByStudentAndLab(roles);
    } catch {
      setFlaggedLabIds(new Set());
      setFlaggedLabsByStudentId({});
      setOverlapByStudentAndLab({});
      setRolesByStudentAndLab({});
    }
  }, []);

  const bootstrapJson = useCallback(async (path) => {
    const response = await apiFetch(`${API_BASE}${path}`, { headers: authHeaders() });
    if (!response.ok) {
      throw new Error(await friendlyLoadErrorFromResponse(response));
    }
    return response.json();
  }, []);

  const fetchOverview = useCallback(async () => {
    setLoadingOverview(true);
    setOverviewError(null);
    try {
      const data = await getOrFetchLecturerBootstrap('dashboard', bootstrapJson, { fresh: true });
      setOverview({
        ...EMPTY_OVERVIEW,
        ...data,
        recentSubmissions: data.recentSubmissions ?? [],
        students: data.students ?? [],
        labs: data.labs ?? [],
        scoreRows: data.scoreRows ?? [],
      });
    } catch (err) {
      setOverview(EMPTY_OVERVIEW);
      setOverviewError(toFriendlyError(err, 'read'));
    } finally {
      setLoadingOverview(false);
    }
  }, [bootstrapJson]);

  const fetchChallengesForLab = useCallback(async (labId) => {
    if (!labId) {
      setChallenges([]);
      setChallengesLabId(null);
      return;
    }
    try {
      const response = await apiFetch(`${API_BASE}/api/labs/${labId}/challenges/list`, { headers: authHeaders() });
      if (!response.ok) {
        setChallenges([]);
        setChallengesLabId(null);
        return;
      }
      const data = await response.json();
      setChallenges(Array.isArray(data) ? data : []);
      setChallengesLabId(labId);
    } catch {
      setChallenges([]);
      setChallengesLabId(null);
    }
  }, []);

  const fetchSubmissions = useCallback(async (labId, page = 0, sort = 'studentName,asc', search = '') => {
    if (!labId) return;
    setLoadingSubmissions(true);
    setSubmissionsError(null);
    try {
      const searchQuery = search.trim() ? `&search=${encodeURIComponent(search.trim())}` : '';
      const response = await apiFetch(
        `${API_BASE}/api/labs/${labId}/submissions?page=${page}&size=${ROSTER_PAGE_SIZE}&sort=${encodeURIComponent(sort)}${searchQuery}`,
        { headers: authHeaders() }
      );

      if (!response.ok) {
        setSubmissions([]);
        setPagination((prev) => ({ ...prev, total: 0, totalPages: 0, page: 0 }));
        setSubmissionsError(await friendlyLoadErrorFromResponse(response));
        return;
      }

      const data = await response.json();
      setSubmissions(data.content ?? []);
      setPagination({
        total: data.totalElements ?? 0,
        page: data.number ?? 0,
        size: data.size ?? ROSTER_PAGE_SIZE,
        totalPages: data.totalPages ?? 0,
      });
    } catch (err) {
      setSubmissions([]);
      setPagination((prev) => ({ ...prev, total: 0, totalPages: 0, page: 0 }));
      setSubmissionsError(toFriendlyError(err, 'read'));
    } finally {
      setLoadingSubmissions(false);
    }
  }, []);

  const fetchChallengeSubmissions = useCallback(async (labId, challengeId, page = 0, sort = 'studentName,asc') => {
    if (!labId || !challengeId) return;
    setLoadingChallengeSubmissions(true);
    setChallengeSubmissionsError(null);
    try {
      const response = await apiFetch(
        `${API_BASE}/api/labs/${labId}/challenges/${challengeId}/students?page=${page}&size=${ROSTER_PAGE_SIZE}&sort=${encodeURIComponent(sort)}`,
        { headers: authHeaders() },
      );

      if (!response.ok) {
        setChallengeSubmissions([]);
        setChallengePagination((prev) => ({ ...prev, total: 0, totalPages: 0, page: 0 }));
        setChallengeSubmissionsError(await friendlyLoadErrorFromResponse(response));
        return;
      }

      const data = await response.json();
      setChallengeSubmissions(data.content ?? []);
      setChallengePagination({
        total: data.totalElements ?? 0,
        page: data.number ?? 0,
        size: data.size ?? ROSTER_PAGE_SIZE,
        totalPages: data.totalPages ?? 0,
      });
    } catch (err) {
      setChallengeSubmissions([]);
      setChallengePagination((prev) => ({ ...prev, total: 0, totalPages: 0, page: 0 }));
      setChallengeSubmissionsError(toFriendlyError(err, 'read'));
    } finally {
      setLoadingChallengeSubmissions(false);
    }
  }, []);

  const fetchLabStatistics = useCallback(async (labId) => {
    if (!labId) return;
    setLoadingStatistics(true);
    setStatisticsError(null);
    try {
      const response = await apiFetch(`${API_BASE}/api/labs/${labId}/statistics`, { headers: authHeaders() });
      if (!response.ok) {
        setLabStatistics(null);
        setStatisticsError(await friendlyLoadErrorFromResponse(response));
        return;
      }
      const data = await response.json();
      setLabStatistics({
        ...data,
        gradeDistribution: data.gradeDistribution ?? [],
      });
    } catch (err) {
      setLabStatistics(null);
      setStatisticsError(toFriendlyError(err, 'read'));
    } finally {
      setLoadingStatistics(false);
    }
  }, []);

  const applyGradeOverviewPayload = useCallback((data) => {
    setGradeOverview({
      labs: data.labs ?? [],
      content: data.content ?? [],
    });
    setGradeOverviewPagination({
      total: data.totalElements ?? 0,
      page: data.page ?? 0,
      size: data.size ?? GRADE_OVERVIEW_PAGE_SIZE,
      totalPages: data.totalPages ?? 0,
    });
  }, []);

  const fetchGradeOverview = useCallback(async (page = 0, sort = 'studentName,asc', search = '', { fresh = false } = {}) => {
    setLoadingGradeOverview(true);
    setGradeOverviewError(null);
    try {
      if (fresh) {
        invalidateLecturerBootstrap('score');
      }
      const useBootstrap =
        page === 0 && sort === 'studentName,asc' && !String(search || '').trim();
      let data;
      if (useBootstrap) {
        data = await getOrFetchLecturerBootstrap('score', bootstrapJson, { fresh: true });
      } else {
        const searchQuery = search.trim() ? `&search=${encodeURIComponent(search.trim())}` : '';
        const response = await apiFetch(
          `${API_BASE}/api/lecturer/grade-overview?page=${page}&size=${GRADE_OVERVIEW_PAGE_SIZE}&sort=${encodeURIComponent(sort)}${searchQuery}`,
          { headers: authHeaders() },
        );
        if (!response.ok) {
          setGradeOverview({ labs: [], content: [] });
          setGradeOverviewPagination((prev) => ({ ...prev, total: 0, totalPages: 0, page: 0 }));
          setGradeOverviewError(await friendlyLoadErrorFromResponse(response));
          return;
        }
        data = await response.json();
      }
      applyGradeOverviewPayload(data);
    } catch (err) {
      setGradeOverview({ labs: [], content: [] });
      setGradeOverviewPagination((prev) => ({ ...prev, total: 0, totalPages: 0, page: 0 }));
      setGradeOverviewError(toFriendlyError(err, 'read'));
    } finally {
      setLoadingGradeOverview(false);
    }
  }, [applyGradeOverviewPayload, bootstrapJson]);

  const fetchGradingLabsBootstrap = useCallback(async () => {
    setLoadingLabs(true);
    setLabsError(null);
    try {
      let data = await getOrFetchLecturerBootstrap('grading', bootstrapJson, { fresh: true });
      let nextLabs = Array.isArray(data) ? data : [];
      if (nextLabs.some((lab) => !Array.isArray(lab.challenges))) {
        invalidateLecturerBootstrap('grading');
        data = await getOrFetchLecturerBootstrap('grading', bootstrapJson, { fresh: true });
        nextLabs = Array.isArray(data) ? data : [];
      }
      setLabs(nextLabs);
      if (nextLabs.length === 0) {
        clearLabDetailState();
      }
    } catch (err) {
      setLabs([]);
      clearLabDetailState();
      setLabsError(toFriendlyError(err, 'read'));
    } finally {
      setLoadingLabs(false);
    }
  }, [bootstrapJson, clearLabDetailState]);


  useEffect(() => {
    const timer = setTimeout(() => setRosterSearch(rosterSearchInput), 300);
    return () => clearTimeout(timer);
  }, [rosterSearchInput]);

  useEffect(() => {
    const timer = setTimeout(() => setGradeOverviewSearch(gradeOverviewSearchInput), 300);
    return () => clearTimeout(timer);
  }, [gradeOverviewSearchInput]);

  useEffect(() => {
    if (activeNav === 'dashboard') {
      fetchOverview();
      fetchPlagiarismFlags();
      // Labs for lab-detail picker are secondary to overview first paint.
      void fetchLabs();
      return;
    }
    if (activeNav === 'grading') {
      fetchGradingLabsBootstrap();
    }
  }, [activeNav, fetchOverview, fetchPlagiarismFlags, fetchLabs, fetchGradingLabsBootstrap]);

  useEffect(() => {
    if (activeNav === 'score') {
      fetchGradeOverview(0, formatGradeOverviewSortParam(gradeOverviewSort), gradeOverviewSearch);
    }
  }, [activeNav, fetchGradeOverview, gradeOverviewSort, gradeOverviewSearch]);

  const fetchRanking = useCallback(async ({ fresh = false } = {}) => {
    setLoadingRanking(true);
    setRankingError(null);
    try {
      if (fresh) {
        invalidateLecturerBootstrap('ranking');
      }
      const data = await getOrFetchLecturerBootstrap('ranking', bootstrapJson, { fresh: true });
      setRankingBoard({
        weekStart: data.weekStart ?? null,
        weekEnd: data.weekEnd ?? null,
        rows: Array.isArray(data.rows) ? data.rows : [],
      });
    } catch (err) {
      setRankingBoard({ weekStart: null, weekEnd: null, rows: [] });
      setRankingError(toFriendlyError(err, 'read'));
    } finally {
      setLoadingRanking(false);
    }
  }, [bootstrapJson]);

  useEffect(() => {
    if (activeNav === 'ranking') {
      fetchRanking();
    }
  }, [activeNav, fetchRanking]);

  useEffect(() => {
    if (selectedLabId) {
      setActiveTab('overview');
      setChallenges([]);
      setChallengesLabId(null);
      setChallengePagination((prev) => ({ ...prev, page: 0 }));
      setRosterSort({ field: 'studentName', direction: 'asc' });
      setChallengeSort({ field: 'studentName', direction: 'asc' });
      setRosterSearchInput('');
      setRosterSearch('');
      void Promise.all([
        fetchSubmissions(selectedLabId, 0, 'studentName,asc', ''),
        fetchLabStatistics(selectedLabId),
        fetchChallengesForLab(selectedLabId),
      ]);
    }
  }, [selectedLabId, fetchSubmissions, fetchLabStatistics, fetchChallengesForLab]);

  useEffect(() => {
    if (!selectedLabId) return;
    fetchSubmissions(selectedLabId, 0, `${rosterSort.field},${rosterSort.direction}`, rosterSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally refetch on search only
  }, [rosterSearch]);

  const activeChallengeId = useMemo(() => {
    if (activeTab === 'overview' || !selectedLabId || challengesLabId !== selectedLabId) {
      return null;
    }
    return challenges.some((challenge) => challenge.id === activeTab) ? activeTab : null;
  }, [activeTab, selectedLabId, challengesLabId, challenges]);

  useEffect(() => {
    if (!selectedLabId || !activeChallengeId) {
      return;
    }
    fetchChallengeSubmissions(
      selectedLabId,
      activeChallengeId,
      challengePagination.page,
      `${challengeSort.field},${challengeSort.direction}`,
    );
  }, [selectedLabId, activeChallengeId, challengePagination.page, challengeSort, fetchChallengeSubmissions]);

  const handleLabChange = (labId) => {
    if (labId === selectedLabId) return;
    setActiveTab('overview');
    setSelectedLabId(labId);
    setPagination((prev) => ({ ...prev, page: 0 }));
  };
  const handlePageChange = (newPage) => {
    if (selectedLabId) {
      fetchSubmissions(selectedLabId, newPage, `${rosterSort.field},${rosterSort.direction}`, rosterSearch);
    }
  };

  const handleRosterSort = (field) => {
    const next = toggleSortState(rosterSort, field);
    setRosterSort(next);
    setPagination((prev) => ({ ...prev, page: 0 }));
    if (selectedLabId) {
      fetchSubmissions(selectedLabId, 0, `${next.field},${next.direction}`, rosterSearch);
    }
  };

  const handleChallengeSort = (field) => {
    const next = toggleSortState(challengeSort, field);
    setChallengeSort(next);
    setChallengePagination((prev) => ({ ...prev, page: 0 }));
  };

  const handleChallengePageChange = (newPage) => {
    setChallengePagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleChallengeTabSelect = (challengeId) => {
    setActiveTab(challengeId);
    setChallengePagination((prev) => ({ ...prev, page: 0 }));
  };

  const handleRefresh = () => {
    if (activeNav === 'score') {
      fetchGradeOverview(
        gradeOverviewPagination.page,
        formatGradeOverviewSortParam(gradeOverviewSort),
        gradeOverviewSearch,
      );
      fetchPlagiarismFlags();
      return;
    }
    fetchOverview();
    fetchLabs();
    fetchPlagiarismFlags();
    if (selectedLabId) {
      void Promise.all([
        fetchSubmissions(selectedLabId, pagination.page, `${rosterSort.field},${rosterSort.direction}`, rosterSearch),
        fetchLabStatistics(selectedLabId),
        fetchChallengesForLab(selectedLabId),
      ]);
      if (activeChallengeId) {
        fetchChallengeSubmissions(
          selectedLabId,
          activeChallengeId,
          challengePagination.page,
          `${challengeSort.field},${challengeSort.direction}`,
        );
      }
    }
  };
  const handleGradeOverviewPageChange = (newPage) => {
    fetchGradeOverview(newPage, formatGradeOverviewSortParam(gradeOverviewSort), gradeOverviewSearch);
  };

  const handleGradeOverviewSort = (field) => {
    const next = toggleSortState(gradeOverviewSort, field);
    setGradeOverviewSort(next);
    setGradeOverviewPagination((prev) => ({ ...prev, page: 0 }));
  };

  const handleHistorySort = (field) => {
    setHistorySort((prev) => toggleSortState(prev, field));
    setHistoryPage(0);
  };

  const handleHistoryLabFilterChange = (labName) => {
    setHistoryLabFilter(labName);
    setHistoryPage(0);
  };

  const fetchStudentSubmissionHistory = useCallback(async (studentId) => {
    setLoadingGradeStudentHistory(true);
    setGradeStudentHistoryError(null);
    try {
      const response = await apiFetch(`${API_BASE}/api/analytics/student/${studentId}`, {
        headers: authHeaders(),
      });
      if (!response.ok) {
        throw new Error(await friendlyLoadErrorFromResponse(response));
      }
      const data = await response.json();
      setGradeStudentHistory(Array.isArray(data.submissionHistory) ? data.submissionHistory : []);
    } catch (err) {
      setGradeStudentHistory([]);
      setGradeStudentHistoryError(toFriendlyError(err, 'read'));
    } finally {
      setLoadingGradeStudentHistory(false);
    }
  }, []);

  const handleGradeStudentSelect = (student) => {
    setSelectedGradeStudent(student);
    setHistoryLabFilter('All Labs');
    setHistorySort({ field: 'submittedAt', direction: 'desc' });
    setHistoryPage(0);
    if (student?.studentId) {
      void fetchStudentSubmissionHistory(student.studentId);
    }
  };

  const gradeStudentHistoryLabOptions = useMemo(() => {
    const labNames = gradeStudentHistory
      .map((item) => item.labName)
      .filter((name) => name != null && String(name).trim().length > 0);
    return ['All Labs', ...Array.from(new Set(labNames))];
  }, [gradeStudentHistory]);

  const filteredGradeStudentHistoryRows = useMemo(() => {
    if (!selectedGradeStudent) return [];
    const filtered = gradeStudentHistory.filter((item) => {
      if (historyLabFilter === 'All Labs') return true;
      return item.labName === historyLabFilter;
    });
    const mapped = filtered.map((item) => ({
      studentName: selectedGradeStudent.studentName,
      irn: selectedGradeStudent.irn,
      labName: item.labName,
      submittedAt: item.submittedAt,
      score: item.score,
    }));
    return sortRows(mapped, historySort.field, historySort.direction, (row) => {
      if (historySort.field === 'submittedAt') return row.submittedAt;
      if (historySort.field === 'score') return row.score;
      return row[historySort.field];
    });
  }, [gradeStudentHistory, historyLabFilter, historySort, selectedGradeStudent]);

  const historyPagination = useMemo(() => {
    const total = filteredGradeStudentHistoryRows.length;
    const totalPages = Math.max(Math.ceil(total / HISTORY_PAGE_SIZE), 1);
    const page = Math.min(Math.max(historyPage, 0), totalPages - 1);
    return {
      page,
      size: HISTORY_PAGE_SIZE,
      total,
      totalPages,
    };
  }, [filteredGradeStudentHistoryRows, historyPage]);

  const pagedGradeStudentHistoryRows = useMemo(() => {
    const start = historyPagination.page * HISTORY_PAGE_SIZE;
    return filteredGradeStudentHistoryRows.slice(start, start + HISTORY_PAGE_SIZE);
  }, [filteredGradeStudentHistoryRows, historyPagination.page]);

  const selectedLab = useMemo(
    () => labs.find((lab) => lab.id === selectedLabId),
    [labs, selectedLabId]
  );

  const activeChallengeTab = useMemo(() => {
    const index = challenges.findIndex((challenge) => challenge.id === activeTab);
    if (index < 0) return null;
    return { challenge: challenges[index], index };
  }, [challenges, activeTab]);

  const challengeTabLabel = (challenge, index) => challenge.name ?? `Challenge ${index + 1}`;

  const labStatFields = useMemo(() => {
    const average = labStatistics?.averageScore;
    const completion = labStatistics?.completionRate;
    const lowest = labStatistics?.lowestScore;
    return [
      {
        label: 'Average Score',
        value: formatNumber(average),
        raw: average,
        max: 100,
        problem: typeof average === 'number' && average < 50,
      },
      {
        label: 'Completion Rate',
        value: formatPercent(completion),
        raw: completion,
        max: 100,
        problem: typeof completion === 'number' && completion < 50,
      },
      { label: 'Highest Score', value: formatNumber(labStatistics?.highestScore), raw: labStatistics?.highestScore, max: 100 },
      {
        label: 'Lowest Score',
        value: formatNumber(lowest),
        raw: lowest,
        max: 100,
        problem: typeof lowest === 'number' && lowest < 50,
      },
      { label: 'Total Attempts', value: formatNumber(labStatistics?.totalAttempts) },
      { label: 'Enrolled Students', value: formatNumber(labStatistics?.studentCount) },
      { label: 'Students Submitted', value: formatNumber(labStatistics?.studentsSubmitted) },
    ];
  }, [labStatistics]);

  const exportOverview = async (format) => {
    if (!selectedLabId) return;
    const all = await fetchAllLabSubmissions(selectedLabId, `${rosterSort.field},${rosterSort.direction}`);
    const rows = all.map((r) => ({
      'Student Name': r.studentName ?? '',
      'Student ID': r.studentCode ?? '',
      Attempts: r.attempt ?? 0,
      'Lab Score': r.score != null ? formatNumber(r.score) : 'Not Submitted',
      ...pillarExportFields(r, { blank: formatNumber(null) }),
      'Last Submitted': r.submittedAt ?? '—',
    }));
    const labName = selectedLab?.name ?? selectedLabId;
    await exportRosterRows(format, {
      rows,
      labName,
      fileBase: `lab_${String(labName).replace(/\s+/g, '_')}_roster`,
    });
  };

  const handleExportGradeOverview = async (format) => {
    const { labs, students } = await fetchAllGradeOverview(formatGradeOverviewSortParam(gradeOverviewSort));
    if (!students.length) return;
    await exportGradeOverview(format, { labs, students });
  };

  const handleRosterView = (student) => {
    setSelectedRosterStudent(student);
    setShowAttemptHistory(true);
  };

  const handleViewPlagiarism = (student) => {
    setPlagiarismStudent(student);
    setShowPlagiarismInvestigation(true);
  };

  const handleChallengeView = (student) => {
    setSelectedChallengeStudent(student);
    setShowChallengeDrawer(true);
  };

  const overviewCards = useMemo(() => {
    const average = typeof overview.averageScore === 'number' ? overview.averageScore : null;
    const atRisk = typeof overview.atRiskStudents === 'number' ? overview.atRiskStudents : null;
    const averageProblem = average != null && average < 50;
    const atRiskProblem = (atRisk ?? 0) > 0;
    return [
      {
        id: 'students',
        title: 'Total Students',
        value: formatNumber(overview.totalStudents),
        rawValue: typeof overview.totalStudents === 'number' ? overview.totalStudents : null,
        formatter: formatNumber,
        baseline: 'enrolled',
        hint: 'Enrolled students in the current quarter',
        icon: <UsersThree weight="duotone" className="h-5 w-5" aria-hidden="true" />,
        iconSurface: 'bg-surface-secondary text-foreground-secondary',
      },
      {
        id: 'average',
        title: 'Average Score',
        value: formatNumber(overview.averageScore),
        rawValue: average,
        formatter: formatNumber,
        baseline: 'of 100',
        goal: 100,
        problem: averageProblem,
        hint: 'Official-lab average · pass line 50',
        icon: <ChartBar weight="duotone" className="h-5 w-5" aria-hidden="true" />,
        iconSurface: averageProblem
          ? 'bg-warning-bg text-warning-text'
          : 'bg-surface-secondary text-foreground-secondary',
      },
      {
        id: 'labs',
        title: 'Total Labs',
        value: formatNumber(overview.totalLabs),
        rawValue: typeof overview.totalLabs === 'number' ? overview.totalLabs : null,
        formatter: formatNumber,
        baseline: 'current',
        hint: 'Labs in the current quarter',
        icon: <FolderOpen weight="duotone" className="h-5 w-5" aria-hidden="true" />,
        iconSurface: 'bg-surface-secondary text-foreground-secondary',
      },
      {
        id: 'atRisk',
        title: 'At-Risk Students',
        value: formatNumber(overview.atRiskStudents),
        rawValue: atRisk,
        formatter: formatNumber,
        baseline: 'under 50',
        problem: atRiskProblem,
        hint: 'Score total under 50 · open list',
        icon: <WarningCircle weight="duotone" className="h-5 w-5" aria-hidden="true" />,
        iconSurface: atRiskProblem
          ? 'bg-warning-bg text-warning-text'
          : 'bg-surface-secondary text-foreground-secondary',
      },
    ];
  }, [overview]);

  const handleShellCommand = useCallback((cmd) => {
    if (cmd === 'home') navigate(ROUTES.lecturerDashboard);
    else if (cmd === 'studentArea') {
      void awaitStudentAreaAfterLogin().then((allowed) => {
        if (allowed) navigate(ROUTES.studentDashboard);
      });
    }
    else if (cmd === 'changePassword' || cmd === 'editProfile') setShowProfile(true);
  }, [navigate]);

  const handleNavChange = useCallback((navId) => {
    const target = LECTURER_NAV_TO_ROUTE[navId];
    if (target) navigate(target);
  }, [navigate]);

  // Grading must not wait on overview; Dashboard first paint is overview only.
  const isInitialLoading =
    activeNav === 'dashboard'
      ? loadingOverview
      : activeNav === 'grading'
        ? loadingLabs
        : false;

  return (
    <>
      <AppShell
        user={user}
        onLogout={onLogout}
        showNav
        hideHistory
        showStudentArea={hasRole(user?.roles, 'ADMIN')}
        activeNav={activeNav}
        onNavigate={handleNavChange}
        onCommand={handleShellCommand}
        className={activeNav === 'score' || activeNav === 'ranking' ? 'flex min-h-0 flex-col' : ''}
      >
        {isInitialLoading ? (
          <LoadingSpinner />
        ) : activeNav === 'dashboard' ? (
          <div className="max-w-full space-y-6">
            {(overviewError || labsError) && (
              <div className="rounded-xl border border-warning bg-warning-bg p-4 text-sm text-warning-text">
                {[overviewError, labsError].filter(Boolean).join(' · ')}
              </div>
            )}

            <OverviewPanel overviewCards={overviewCards} onSelect={setOverviewDetail} />
            {overviewDetail && (
              <OverviewDetailDialog
                detailId={overviewDetail}
                overview={overview}
                onClose={() => setOverviewDetail(null)}
              />
            )}

            <DashboardSection
              title="Grading overview"
              actions={
                <button
                  onClick={handleRefresh}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border transition-colors hover:bg-surface-secondary"
                  title="Refresh"
                >
                  <RefreshCw className={`w-4 h-4 text-foreground-secondary ${loadingOverview || loadingSubmissions ? 'animate-spin' : ''}`} />
                </button>
              }
            >
              <div className="grid min-w-0 gap-6 lg:grid-cols-[0.28fr_minmax(0,1fr)]">
                <div className="rounded-2xl border border-border bg-surface p-5 shadow-stage-1 transition-colors">
                  <div className="mb-3">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-foreground-muted">
                      Select Lab Assignment
                    </h3>
                  </div>
                  <div className="space-y-1.5">
                    {labs.length === 0 ? (
                      <p className="text-sm text-foreground-muted text-center py-4">No labs available</p>
                    ) : (
                      labs.map((lab) => (
                        <button
                          key={lab.id}
                          type="button"
                          onClick={() => handleLabChange(lab.id)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                            selectedLabId === lab.id
                              ? 'bg-primary-light font-semibold text-primary-text ring-1 ring-inset ring-primary/35'
                              : 'text-foreground-secondary hover:bg-surface-secondary hover:text-foreground'
                          }`}
                        >
                          <div className="inline-flex min-w-0 items-center leading-4">
                            <span className="truncate">{formatText(lab.name)}</span>
                            <PlagiarismDangerMark show={labHasPlagiarism(lab.id, flaggedLabIds)} />
                          </div>
                          {selectedLabId === lab.id && (
                            <ChevronRight className="h-4 w-4 shrink-0 text-primary" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div className="min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-stage-1 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <h3 className="inline-flex h-5 min-w-0 items-center leading-5 text-base font-semibold text-foreground">
                        <span className="truncate">{formatText(selectedLab?.name)}</span>
                        <PlagiarismDangerMark show={labHasPlagiarism(selectedLab?.id, flaggedLabIds)} />
                      </h3>
                    </div>
                  </div>

                  <div className="mt-4 min-w-0">
                    <div className="flex min-w-0 flex-wrap gap-2 border-b border-border pb-2 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveTab('overview')}
                        className={tabClass(activeTab === 'overview')}
                      >
                        Overview
                      </button>
                      {challenges.map((challenge, index) => (
                        <button
                          key={challenge.id}
                          type="button"
                          onClick={() => handleChallengeTabSelect(challenge.id)}
                          className={tabClass(activeTab === challenge.id)}
                        >
                          {challengeTabLabel(challenge, index)}
                        </button>
                      ))}
                    </div>

                    <div className="mt-6">
                      {!selectedLabId ? (
                        <p className="py-12 text-center text-sm text-foreground-muted">
                          No labs in the current quarter.
                        </p>
                      ) : activeTab === 'overview' ? (
                        <div className="space-y-6">
                          {statisticsError && (
                            <p className="text-sm text-warning-text">{statisticsError}</p>
                          )}

                          {loadingStatistics ? (
                            <div className="flex items-center justify-center py-8">
                              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                            </div>
                          ) : (
                            <>
                              <div className="grid w-full grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-3">
                                {labStatFields.map((stat) => (
                                  <div key={stat.label} className="min-w-0">
                                    <p className="text-xs text-foreground-muted">{stat.label}</p>
                                    <p className={`text-xl font-medium tabular-nums ${stat.problem ? 'text-warning-text' : 'text-foreground'}`}>
                                      {stat.value}
                                    </p>
                                    {stat.max != null && stat.raw != null ? (
                                      <KpiTickBar
                                        value={stat.raw}
                                        max={stat.max}
                                        problem={stat.problem}
                                        label={stat.label}
                                      />
                                    ) : null}
                                  </div>
                                ))}
                              </div>

                              <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground-muted">
                                  Grade distribution
                                </p>
                                {hasItems(labStatistics?.gradeDistribution) ? (
                                  <GradeDistributionChart distribution={labStatistics.gradeDistribution} />
                                ) : (
                                  <p className="mt-3 text-sm text-foreground-secondary">No data available</p>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <ExportMenu onExport={exportOverview} />
                              </div>
                            </>
                          )}

                          <div>
                            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <h4 className="text-sm font-semibold text-foreground">Student roster</h4>
                              <div className="relative">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
                                <input
                                  type="text"
                                  value={rosterSearchInput}
                                  onChange={(e) => setRosterSearchInput(e.target.value)}
                                  placeholder="Search by name or ID..."
                                  className="w-full sm:w-72 rounded-lg border border-border bg-surface-secondary py-2 pl-9 pr-4 text-sm text-foreground placeholder-foreground-disabled focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                              </div>
                            </div>
                            {submissionsError && (
                              <p className="mb-4 text-sm text-warning-text">{submissionsError}</p>
                            )}
                            {loadingSubmissions ? (
                              <div className="flex items-center justify-center py-12">
                                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                              </div>
                            ) : (
                              <SubmissionTable
                                submissions={submissions}
                                summary={{
                                  studentsSubmitted: labStatistics?.studentsSubmitted ?? null,
                                  studentCount: labStatistics?.studentCount ?? null,
                                  completionRate: labStatistics?.completionRate ?? null,
                                  plagiarismRate: labStatistics?.plagiarismRate ?? null,
                                }}
                                pagination={pagination}
                                onPageChange={handlePageChange}
                                onView={handleRosterView}
                                onViewPlagiarism={handleViewPlagiarism}
                                requireSubmissionForView={false}
                                sortState={rosterSort}
                                onSort={handleRosterSort}
                                labId={selectedLabId}
                                overlapByStudentAndLab={overlapByStudentAndLab}
                              />
                            )}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="mb-4 flex items-center justify-between gap-3">
                            <div>
                              <h4 className="text-base font-semibold text-foreground">
                                {activeChallengeTab
                                  ? `${activeChallengeTab.challenge.name ?? `Challenge ${activeChallengeTab.index + 1}`} Submissions`
                                  : 'Challenge Submissions'}
                              </h4>
                            </div>
                          </div>
                          {challengeSubmissionsError && (
                            <p className="mb-4 text-sm text-warning-text">{challengeSubmissionsError}</p>
                          )}
                          {loadingChallengeSubmissions ? (
                            <div className="flex items-center justify-center py-12">
                              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                            </div>
                          ) : (
                            <SubmissionTable
                              submissions={challengeSubmissions}
                              pagination={challengePagination}
                              onPageChange={handleChallengePageChange}
                              onView={handleChallengeView}
                              onViewPlagiarism={handleViewPlagiarism}
                              attemptLabel="Attempts"
                              viewLabel="View Submission"
                              sortState={challengeSort}
                              onSort={handleChallengeSort}
                              labId={selectedLabId}
                              overlapByStudentAndLab={overlapByStudentAndLab}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </DashboardSection>
          </div>
        ) : activeNav === 'ranking' ? (
          <div className="flex max-w-full min-h-0 flex-1 flex-col">
            <DashboardSection
              title="Ranking"
              className="flex min-h-0 flex-1 flex-col"
              contentClassName="flex min-h-0 flex-1 flex-col gap-4"
              actions={
                <button
                  onClick={() => fetchRanking({ fresh: true })}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border transition-colors hover:bg-surface-secondary"
                  title="Refresh"
                  type="button"
                >
                  <RefreshCw className={`w-4 h-4 text-foreground-secondary ${loadingRanking ? 'animate-spin' : ''}`} />
                </button>
              }
            >
              <RankingBoard
                weekStart={rankingBoard.weekStart}
                weekEnd={rankingBoard.weekEnd}
                rows={rankingBoard.rows}
                loading={loadingRanking}
                error={rankingError}
              />
            </DashboardSection>
          </div>
        ) : activeNav === 'score' ? (
          <div className="flex max-w-full min-h-0 flex-1 flex-col">
            <DashboardSection
              title="Score"
              className="flex min-h-0 flex-1 flex-col"
              contentClassName="flex min-h-0 flex-1 flex-col gap-6"
              actions={
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  <div className="relative w-full sm:w-auto">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
                    <input
                      type="text"
                      value={gradeOverviewSearchInput}
                      onChange={(e) => setGradeOverviewSearchInput(e.target.value)}
                      placeholder="Search by name or IRN..."
                      className="w-full rounded-lg border border-border bg-surface-secondary py-2 pl-9 pr-4 text-sm text-foreground placeholder-foreground-disabled focus:outline-none focus:ring-2 focus:ring-primary sm:w-56 md:w-72"
                    />
                  </div>
                  <ExportMenu
                    onExport={handleExportGradeOverview}
                    disabled={loadingGradeOverview || gradeOverviewPagination.total === 0}
                  />
                  <button
                    onClick={() => fetchGradeOverview(gradeOverviewPagination.page, formatGradeOverviewSortParam(gradeOverviewSort), gradeOverviewSearch, { fresh: true })}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border transition-colors hover:bg-surface-secondary"
                    title="Refresh"
                  >
                    <RefreshCw className={`w-4 h-4 text-foreground-secondary ${loadingGradeOverview ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              }
            >
              {gradeOverviewError && (
                <p className="shrink-0 text-sm text-warning-text">{gradeOverviewError}</p>
              )}
              <GradeOverviewTable
                className="min-h-0 flex-1"
                labs={gradeOverview.labs}
                students={gradeOverview.content}
                loading={loadingGradeOverview}
                pagination={gradeOverviewPagination}
                onPageChange={handleGradeOverviewPageChange}
                selectedStudentId={selectedGradeStudent?.studentId}
                onStudentSelect={handleGradeStudentSelect}
                sortState={gradeOverviewSort}
                onSort={handleGradeOverviewSort}
                flaggedLabIds={flaggedLabIds}
                flaggedLabsByStudentId={flaggedLabsByStudentId}
                overlapByStudentAndLab={overlapByStudentAndLab}
                rolesByStudentAndLab={rolesByStudentAndLab}
              />
              {selectedGradeStudent && (
                <GradeOverviewSubmissionHistory
                  student={selectedGradeStudent}
                  rows={pagedGradeStudentHistoryRows}
                  loading={loadingGradeStudentHistory}
                  error={gradeStudentHistoryError}
                  labFilter={historyLabFilter}
                  onLabFilterChange={handleHistoryLabFilterChange}
                  sortState={historySort}
                  onSort={handleHistorySort}
                  labOptions={gradeStudentHistoryLabOptions}
                  pagination={historyPagination}
                  onPageChange={setHistoryPage}
                />
              )}
            </DashboardSection>
          </div>
        ) : activeNav === 'grading' ? (
          <div className="max-w-full space-y-6">
            <DashboardSection title="Grading">
              <BulkGradingPanel labs={labs} />
            </DashboardSection>
          </div>
        ) : activeNav === 'users' ? (
          <div className="max-w-full">
            <UserManagement hideNav noShell user={user} onLogout={onLogout} />
          </div>
        ) : activeNav === 'terms' ? (
          <TermManagement />
        ) : activeNav === 'projects' ? (
          <div className="max-w-full">
            <SolutionManagement />
          </div>
        ) : activeNav === 'reports' ? (
          <ReportsPage />
        ) : activeNav === 'feedback' ? (
          <FeedbackInbox />
        ) : activeNav === 'blitzBank' ? (
          <BlitzQuestionBank />
        ) : activeNav === 'holidays' ? (
          <HolidayManagement />
        ) : activeNav === 'gacha' ? (
          <GachaManagement />
        ) : null}
      </AppShell>

      {showProfile && (
        <ChangePasswordModal isOpen={showProfile} user={user} onClose={() => setShowProfile(false)} />
      )}

      <LabAttemptHistoryDrawer
        open={showAttemptHistory}
        onClose={() => {
          setShowAttemptHistory(false);
          setSelectedRosterStudent(null);
        }}
        labId={selectedLabId}
        student={selectedRosterStudent}
        labName={selectedLab?.name}
      />

      <PlagiarismInvestigationDrawer
        open={showPlagiarismInvestigation}
        onClose={() => {
          setShowPlagiarismInvestigation(false);
          setPlagiarismStudent(null);
        }}
        labId={selectedLabId}
        student={plagiarismStudent}
        labName={selectedLab?.name}
      />

      <LecturerSubmissionDrawer
        open={showChallengeDrawer}
        onClose={() => {
          setShowChallengeDrawer(false);
          setSelectedChallengeStudent(null);
        }}
        labId={selectedLabId}
        challengeId={activeTab !== 'overview' ? activeTab : null}
        challengeLabel={activeChallengeTab ? challengeTabLabel(activeChallengeTab.challenge, activeChallengeTab.index) : 'Challenge'}
        hasMmd={activeChallengeTab?.challenge?.hasMmd}
        hasClass={activeChallengeTab?.challenge?.hasClass}
        hasTestcase={activeChallengeTab?.challenge?.hasTestcase}
        student={selectedChallengeStudent}
      />
    </>
  );
}
