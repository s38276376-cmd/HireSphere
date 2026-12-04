import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export const PublicLayout = ({ children }) => {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="flex-grow-1">{children}</main>
      <Footer />
    </div>
  );
};

export default PublicLayout;
