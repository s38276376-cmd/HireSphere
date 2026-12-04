import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { COMPANY_CATALOGUE } from '../config/companyCatalogue';

export const Footer = () => {
  return (
    <footer className="hs-footer">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom border-white border-opacity-10">
          <div className="col-lg-4">
            <BrandLogo light />
            <p className="mt-3 mb-3" style={{ color: '#DCC7AA' }}>
              A modern Applicant Tracking System uniting job discovery, candidate pipelines,
              structured 100-point interviews, and transparent hiring decisions.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/jobs" className="hs-btn-primary hs-btn-sm">
                Explore Jobs
              </Link>
              <Link to="/for-recruiters" className="hs-btn-outline-light hs-btn-sm">
                Hiring Suite
              </Link>
            </div>
          </div>

          <div className="col-6 col-md-4 col-lg-2 offset-lg-2">
            <h6 className="text-white fw-bold mb-3">Candidates</h6>
            <div className="d-flex flex-column gap-2">
              <Link to="/jobs">Browse Jobs</Link>
              <Link to="/companies">Companies</Link>
              <Link to="/resources">Career Guides</Link>
              <Link to="/register?role=candidate">Create Profile</Link>
            </div>
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <h6 className="text-white fw-bold mb-3">Recruiters</h6>
            <div className="d-flex flex-column gap-2">
              <Link to="/for-recruiters">Recruiter Suite</Link>
              <Link to="/register?role=recruiter">Register Employer</Link>
              <Link to="/login">Sign In</Link>
            </div>
          </div>

          <div className="col-md-4 col-lg-2">
            <h6 className="text-white fw-bold mb-3">Featured Companies</h6>
            <div className="d-flex flex-column gap-2">
              {COMPANY_CATALOGUE.map((comp) => (
                <Link key={comp.slug} to={`/companies/featured/${comp.slug}`}>
                  {comp.name}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center pt-3 gap-2">
          <div className="small" style={{ color: '#DCC7AA' }}>
            © {new Date().getFullYear()} HireSphere ATS. Built on MongoDB, Express, React &amp; Node.js.
          </div>
          <div className="small" style={{ color: '#DCC7AA' }}>
            <Link to="/about" className="me-3">
              About HireSphere
            </Link>
            <span>Structured hiring for ambitious teams.</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
