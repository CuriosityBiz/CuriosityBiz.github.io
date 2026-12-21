import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import HomepageProjects from '@site/src/components/HomepageProjects';
import styles from './index.module.css';

export default function Home() {
  return (
    <Layout
      title="Fun side projects that work"
      description="Curiosity Labs — fun, working side projects.">
      <header className="cl-hero">
        <div className="container">
          <span className="cl-badge">Curiosity Labs</span>
          <h1 className="cl-hero-title">
            Fun side projects that work.
          </h1>
          <p className="cl-hero-lede">
            Built for fun first and use second.
          </p>
          <div>
            <Link className="button button--cl-pill" to="/projects">
              Browse the showcase
            </Link>
          </div>
        </div>
      </header>
      <main className={styles.main}>
        <div className="container">
          <h2 className={styles.sectionTitle}>What’s on the shelf</h2>
          <HomepageProjects />
        </div>
      </main>
    </Layout>
  );
}