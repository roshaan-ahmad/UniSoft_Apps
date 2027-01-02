import "../test-generator/test-generator.css";
import "../test-generator/components/portal-ui.css";
import "./suite.css";
import "./ui.css";
import { FileGuard } from "./FileGuard";
import { Loader } from "../test-generator/components/Loader";
export default function SuiteLayout({ children }) { return <><FileGuard /><Loader />{children}</>; }
