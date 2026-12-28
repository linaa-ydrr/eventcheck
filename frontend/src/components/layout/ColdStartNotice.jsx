import { useNetwork } from '../../stores/network';
import Spinner from '../ui/Spinner';

export default function ColdStartNotice() {
  const isSlow = useNetwork((state) => state.slowRequests > 0);
  if (!isSlow) return null;
  return (
    <div role="status" className="bg-sun px-4 py-3">
      <p className="mx-auto flex max-w-6xl items-center gap-3 font-medium">
        <Spinner />
        Le serveur gratuit se réveille. La première page peut prendre jusqu’à une minute, puis tout
        redevient rapide.
      </p>
    </div>
  );
}
