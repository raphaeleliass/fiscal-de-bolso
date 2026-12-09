import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { gsap } from "./gsap";

// Apart from gsap.ts so only the landing page downloads the scroll plugins;
// the auth screens animate with the core alone.
gsap.registerPlugin(ScrollTrigger, SplitText);

export { ScrollTrigger, SplitText };
