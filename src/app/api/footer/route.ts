export const dynamic = 'force-dynamic';
import { createSettingsSectionRoute } from '@/lib/api-helpers';

const { GET, POST } = createSettingsSectionRoute('footer');
export { GET, POST };
