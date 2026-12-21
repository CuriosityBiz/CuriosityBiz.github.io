import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import HomepageProjects from '@site/src/components/HomepageProjects';
import styles from './index.module.css';

export default function Home() {
  return (
    <Layout
      title="Fun side projects by Anish and Bowen"
      description="Curiosity Labs — fun side projects built by Anish and Bowen. Just building stuff for fun.">
      <header className="cl-hero">
        <div className="container">
          <span className="cl-badge">Curiosity Labs</span>
          <h1 className="cl-hero-title">
            Fun side projects by Anish and Bowen.
          </h1>
          <p className="cl-hero-lede">
            Just building stuff for fun — and writing it down so it stays
            findable. Two shelves so far: a memory web for AI tools, and the
            little server that hands it to them.
          </p>
          <div>
            <Link className="button button--cl-pill" to="/docs">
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