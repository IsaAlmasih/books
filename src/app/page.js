import React from "react";
import styles from "./styles.module.css";
import Link from "next/link";


const page = () => {
  return (
    <div>
      <div className={styles.wrapper}>
        <Link href="/dashboard" className={styles.text}>
          Хоска
        </Link>
      </div>
    </div>
  );
};

export default page;
