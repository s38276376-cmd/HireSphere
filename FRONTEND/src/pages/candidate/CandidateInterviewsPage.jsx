import { useEffect, useState } from 'react';
import { Calendar, Download, ExternalLink, MapPin, Video } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import Breadcrumb from '../../components/Breadcrumb';
import CompanyLogo from '../../components/CompanyLogo';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { interviewService } from '../../services/interviewService';
import { formatDate } from '../../utils/formatters';
import { getMeetingJoinState } from '../../utils/meetingUtils';

export const CandidateInterviewsPage = () => {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await interviewService.getMyInterviews();
        setInterviews(res.data?.interviews || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleDownloadIcs = async (id) => {
    const blob = await interviewService.downloadIcsBlob(id);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hiresphere-interview-${id}.ics`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <Breadcrumb
        items={[
          { label: 'Dashboard', to: '/candidate/dashboard' },
          { label: 'Interviews' },
        ]}
      />
      <div className="mb-4">
        <h2 className="hs-page-title">Interview Schedule</h2>
        <p className="hs-page-subtitle">
          View upcoming interview rounds, meeting links, and calendar exports.
        </p>
      </div>

      {loading ? (
        <SkeletonDashboard />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No interviews scheduled yet"
          description="When a recruiter schedules an interview for your application, it will appear here."
        />
      ) : (
        <div className="row g-3">
          {interviews.map((iv) => (
            <div key={iv._id} className="col-lg-6">
              <div className="hs-card h-100">
                <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
                  <div className="d-flex align-items-center gap-3 min-w-0">
                    <CompanyLogo
                      company={iv.jobId?.companyId}
                      name={iv.jobId?.companyId?.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <h5 className="mb-1 text-truncate">{iv.jobId?.title}</h5>
                      <div className="small hs-text-muted">
                        {iv.jobId?.companyId?.name} • {iv.round}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={iv.status} />
                </div>

                <div className="hs-card-soft my-3 small d-flex flex-column gap-2">
                  <div>
                    <strong>Date &amp; Time:</strong> {formatDate(iv.date)} at {iv.time} (
                    {iv.durationMinutes} mins)
                  </div>
                  {(() => {
                    const meetState = getMeetingJoinState(iv);
                    return (
                      <>
                        <div>
                          <strong>Format:</strong> {iv.interviewType}{' '}
                          <StatusBadge status={meetState.badgeStatus} />
                        </div>
                        {meetState.isOnline && iv.status !== 'Cancelled' && (
                          <div className="d-flex flex-column gap-1">
                            {meetState.canJoin ? (
                              <div>
                                <a
                                  href={meetState.validUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hs-btn-primary hs-btn-sm"
                                >
                                  <Video size={14} /> Join Interview (Google Meet)
                                </a>
                              </div>
                            ) : (
                              <>
                                <div>
                                  <button
                                    type="button"
                                    disabled
                                    className="hs-btn-outline hs-btn-sm"
                                  >
                                    <Video size={14} /> Join Interview Unavailable
                                  </button>
                                </div>
                                <div className="small hs-text-muted">{meetState.statusText}</div>
                              </>
                            )}
                          </div>
                        )}
                      </>
                    );
                  })()}
                  {iv.location && (
                    <div className="d-flex align-items-center gap-2">
                      <MapPin size={15} className="hs-text-accent" />
                      <span>{iv.location}</span>
                    </div>
                  )}
                  {iv.notes && (
                    <div className="hs-text-muted">
                      <strong>Notes:</strong> {iv.notes}
                    </div>
                  )}
                </div>

                {iv.status !== 'Cancelled' && (
                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="hs-btn-outline hs-btn-sm"
                      onClick={() => handleDownloadIcs(iv._id)}
                    >
                      <Download size={14} /> Download .ICS
                    </button>
                    {iv.calendarEventUrl && (
                      <a
                        href={iv.calendarEventUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="hs-btn-primary hs-btn-sm"
                      >
                        <ExternalLink size={14} /> Add to Google Calendar
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default CandidateInterviewsPage;
