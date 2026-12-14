import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileQuestion } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 bg-grid-pattern px-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xl p-10 max-w-md w-full text-center">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-5">
          <FileQuestion className="h-7 w-7" />
        </div>
        <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 mb-2">404</h1>
        <p className="text-base font-medium text-slate-600 mb-6">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link to="/">
          <Button className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Return to Home
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
