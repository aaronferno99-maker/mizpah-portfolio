import { useReducedMotion } from 'framer-motion';
import HeroScene from './HeroScene';
import IntroScene from './IntroScene';
import WorkScene from './WorkScene';
import ProjectsScene from './ProjectsScene';
import TopicsScene from './TopicsScene';
import JourneyScene from './JourneyScene';
import RecognitionScene from './RecognitionScene';
import ClosingScene from './ClosingScene';
import './home.css';

const CUTOUT = '/portrait-cutout.webp';

// The built-in avatar has a see-through background; a photo the client uploads is shown in an arch
function portraitOf(profile) {
  const uploaded = profile.heroImage && !/hero-character(-light)?\.jpg$/.test(profile.heroImage);
  return uploaded ? { src: profile.heroImage, uploaded } : { src: CUTOUT, uploaded: false };
}

export default function HomePage({
  data,
  blogData,
  onNavigate,
  onOpenLms,
  onOpenEditor,
  onUpdateHeroImage,
  visitorCount,
}) {
  const still = Boolean(useReducedMotion());
  const portrait = portraitOf(data.profile);
  return (
    <div className={`home ${still ? 'is-still' : ''}`}>
      <div className="home-opening">
        <HeroScene
          data={data}
          blogData={blogData}
          portrait={portrait}
          onNavigate={onNavigate}
          onOpenEditor={onOpenEditor}
          onUpdateHeroImage={onUpdateHeroImage}
        />
        <IntroScene data={data} portrait={portrait} still={still} onNavigate={onNavigate} />
      </div>
      <WorkScene data={data} still={still} onNavigate={onNavigate} />
      <ProjectsScene data={data} onNavigate={onNavigate} />
      <TopicsScene data={data} still={still} />
      <JourneyScene data={data} still={still} onNavigate={onNavigate} />
      <RecognitionScene data={data} still={still} onNavigate={onNavigate} />
      <ClosingScene
        data={data}
        onNavigate={onNavigate}
        onOpenLms={onOpenLms}
        visitorCount={visitorCount}
      />
    </div>
  );
}
