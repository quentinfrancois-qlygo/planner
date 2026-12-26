// Adresse de la base Supabase. Ces deux valeurs sont publiques par nature (elles voyagent dans l'application) :
// ce sont les règles d'accès, côté serveur, qui protègent les données. N'y mets jamais de clé « secret ».
window.LP = window.LP || {};
LP.CONFIG = {
  url: 'https://zwyjrhpxjtzfkxfowwgj.supabase.co',
  cle: 'sb_publishable_-iefmIDGqRgJLdJF7op6YQ_jFz6aYiT',
  site: '', // adresse du site en ligne, s'il existe un jour (téléphones)
};
