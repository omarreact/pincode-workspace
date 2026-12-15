-- Resource links per project: live site, GitHub, HTML download, WordPress theme, content file, sitemap page.
create table if not exists project_links (
  id text primary key,
  project_id text not null references projects (id) on delete cascade,
  kind text not null default 'other',
  label text not null default '',
  url text not null,
  sort_order int not null default 100,
  created_at timestamptz not null default now()
);
create index if not exists project_links_project_idx on project_links (project_id, sort_order);

-- Fill the six WordPress theme projects. A project is matched by its GitHub repo first, then by name.
-- Links that do not exist (no HTML zip for the Next.js sites, no content file in three repos) are left out.
insert into project_links (id, project_id, kind, label, url, sort_order)
select 'seed-' || m.id || '-' || l.kind, m.id, l.kind, l.label, l.url, l.sort_order
from (
  select p.id, case
    when lower(p.github_repo) like '%/mt4-grey-label-kickgent-next' or lower(p.name) like '%kickgent%' then 'kickgent'
    when lower(p.github_repo) like '%/forex-trade-technology-omar' or lower(p.name) like '%forex trade tech%' then 'ftt'
    when lower(p.github_repo) like '%/mt5whitelabel.net' or lower(p.name) like '%mt5%' then 'mt5'
    when lower(p.github_repo) like '%/fexiva' or lower(p.name) like '%fexiva%' or lower(p.name) like '%greylabelforex%' or lower(p.name) like '%grey label forex%' then 'fexiva'
    when lower(p.github_repo) like '%/mt4' or lower(p.name) like '%mt4%' then 'mt4'
    when lower(p.github_repo) like '%/forexgreylabel.io' or lower(p.name) like '%forexgreylabel%' or lower(p.name) like '%forex grey label%' then 'fgl'
  end as site
  from projects p
  where not p.is_sample
) m
join (values
    ('kickgent','live','Live site','https://mt4-grey-label-kickgent-next.vercel.app',1),
    ('kickgent','github','GitHub repository','https://github.com/omarreact/mt4-grey-label-kickgent-next',2),
    ('kickgent','theme','WordPress theme download','https://github.com/omarreact/mt4-grey-label-kickgent-next/raw/claude/wordpress-block-theme/wordpress-block-theme/mt4greylabel-kickgent.zip',4),
    ('kickgent','content','Content file','https://github.com/omarreact/mt4-grey-label-kickgent-next/raw/main/website.xml',5),
    ('kickgent','sitemap','Sitemap page','https://mt4-grey-label-kickgent-next.vercel.app/sitemap',6),
    ('ftt','live','Live site','https://forex-trade-technology-omar.vercel.app',1),
    ('ftt','github','GitHub repository','https://github.com/omarreact/Forex-Trade-Technology-Omar',2),
    ('ftt','theme','WordPress theme download','https://github.com/omarreact/Forex-Trade-Technology-Omar/raw/claude/wordpress-block-theme/wordpress-block-theme/forex-trade-technology.zip',4),
    ('ftt','content','Content file','https://github.com/omarreact/Forex-Trade-Technology-Omar/raw/main/website.xml',5),
    ('ftt','sitemap','Sitemap page','https://forex-trade-technology-omar.vercel.app/sitemap',6),
    ('fgl','live','Live site','https://forexgreylabelio.vercel.app',1),
    ('fgl','github','GitHub repository','https://github.com/omarreact/ForexGreyLabel.io',2),
    ('fgl','html','HTML site download','https://github.com/omarreact/ForexGreyLabel.io/archive/refs/heads/main.zip',3),
    ('fgl','theme','WordPress theme download','https://github.com/omarreact/ForexGreyLabel.io/raw/claude/wordpress-block-theme/wordpress-block-theme/forexgreylabel.zip',4),
    ('fgl','sitemap','Sitemap page','https://forexgreylabelio.vercel.app/sitemap/',6),
    ('mt5','live','Live site','https://mt5wl.vercel.app',1),
    ('mt5','github','GitHub repository','https://github.com/omarreact/mt5whitelabel.net',2),
    ('mt5','html','HTML site download','https://github.com/omarreact/mt5whitelabel.net/archive/refs/heads/main.zip',3),
    ('mt5','theme','WordPress theme download','https://github.com/omarreact/mt5whitelabel.net/raw/claude/wordpress-block-theme/wordpress-block-theme/mt5wl.zip',4),
    ('mt5','sitemap','Sitemap page','https://mt5wl.vercel.app/pages/sitemap.html',6),
    ('fexiva','live','Live site','https://grey-label-forex-net.vercel.app',1),
    ('fexiva','github','GitHub repository','https://github.com/omarreact/Fexiva',2),
    ('fexiva','html','HTML site download','https://grey-label-forex-net.vercel.app/downloads/greylabelforexnet-html-website.zip',3),
    ('fexiva','theme','WordPress theme download','https://github.com/omarreact/Fexiva/raw/claude/wordpress-block-theme/wordpress-block-theme/greylabelforex.zip',4),
    ('fexiva','content','Content file','https://github.com/omarreact/Fexiva/raw/main/greylabelforex.net.docx',5),
    ('fexiva','sitemap','Sitemap page','https://grey-label-forex-net.vercel.app/sitemap/',6),
    ('mt4','live','Live site','https://mt4-six.vercel.app',1),
    ('mt4','github','GitHub repository','https://github.com/omarreact/mt4',2),
    ('mt4','html','HTML site download','https://github.com/omarreact/mt4/archive/refs/heads/main.zip',3),
    ('mt4','theme','WordPress theme download','https://github.com/omarreact/mt4/raw/claude/wordpress-block-theme/wordpress-block-theme/mt4greylabel.zip',4),
    ('mt4','sitemap','Sitemap page','https://mt4-six.vercel.app/sitemap/',6)
) as l(site, kind, label, url, sort_order) on l.site = m.site
on conflict (id) do nothing;

update projects p set github_repo = r.repo
from (values ('kickgent','omarreact/mt4-grey-label-kickgent-next'),('ftt','omarreact/Forex-Trade-Technology-Omar'),('fgl','omarreact/ForexGreyLabel.io'),('mt5','omarreact/mt5whitelabel.net'),('fexiva','omarreact/Fexiva'),('mt4','omarreact/mt4')) as r(site, repo)
where p.github_repo = '' and not p.is_sample and r.site = case
    when lower(p.name) like '%kickgent%' then 'kickgent'
    when lower(p.name) like '%forex trade tech%' then 'ftt'
    when lower(p.name) like '%mt5%' then 'mt5'
    when lower(p.name) like '%fexiva%' or lower(p.name) like '%greylabelforex%' or lower(p.name) like '%grey label forex%' then 'fexiva'
    when lower(p.name) like '%mt4%' then 'mt4'
    when lower(p.name) like '%forexgreylabel%' or lower(p.name) like '%forex grey label%' then 'fgl'
  end;
