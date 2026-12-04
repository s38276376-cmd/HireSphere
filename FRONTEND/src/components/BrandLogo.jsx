export const BrandLogo = ({ light = false, size = 'md' }) => {
  const textColor = light ? '#FFFFFF' : '#132033';
  const fontSize = size === 'sm' ? '18px' : '21px';

  return (
    <span className="d-inline-flex align-items-center gap-2">
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="8" cy="7" r="3" fill="#F7882F" />
        <circle cx="16" cy="5.5" r="2.5" fill="#F7C331" />
        <circle cx="22" cy="11" r="2.7" fill="#F7882F" />
        <circle cx="6.5" cy="15" r="2.5" fill="#DCC7AA" />
        <circle cx="14" cy="14" r="3.4" fill="#F7882F" />
        <circle cx="20.5" cy="19.5" r="2.6" fill="#6B7A8F" />
        <circle cx="11.5" cy="22" r="2.8" fill="#F7882F" />
      </svg>
      <span
        style={{
          color: textColor,
          fontWeight: 800,
          fontSize,
          lineHeight: '26px',
          letterSpacing: '-0.02em',
        }}
      >
        HireSphere
      </span>
    </span>
  );
};

export default BrandLogo;
