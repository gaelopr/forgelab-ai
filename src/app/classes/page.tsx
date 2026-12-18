import Link from "next/link";
import { requireUser } from "@/lib/auth";
import {
  getProfile,
  getProgress,
  getStudentAssignments,
  listClassesForEducator,
  listClassesForStudent,
  listClassAssignments,
  listClassStudents,
} from "@/lib/db";
import { paths } from "@/content";
import { findMilestone, getPath, pathProgress } from "@/lib/curriculum";
import { AppShell } from "@/components/AppShell";
import { AssignClassForm, CreateClassForm, JoinClassForm } from "@/components/ClassForms";
import { formatDate, pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Classes" };

export default async function ClassesPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const lang: Lang = profile.ui_lang;
  const es = lang === "es";
  const isStaff = user.role === "educator" || user.role === "admin";
  const progress = await getProgress(user.id);

  const pathOptions = paths.map((path) => ({
    id: path.id,
    title: pick(path.title, lang),
    milestones: path.stages.flatMap((stage) =>
      stage.project.milestones.map((milestone) => ({
        id: milestone.id,
        title: pick(milestone.title, lang),
      })),
    ),
  }));

  if (!isStaff) {
    const classes = await listClassesForStudent(user.id);
    const assignments = await getStudentAssignments(user.id);
    return (
      <AppShell user={user} profile={profile} lang={lang}>
        <div className="stack-lg">
          <header>
            <p className="eyebrow">{es ? "Clases" : "Classes"}</p>
            <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", marginTop: "0.5rem" }}>
              {es ? "Aprende con tu grupo" : "Learn with your group"}
            </h1>
            <p className="lede" style={{ marginTop: "0.8rem", maxWidth: "56ch" }}>
              {es
                ? "Únete con el código de tu docente y mira el trabajo asignado para tu clase."
                : "Join with your educator's code and see the work assigned to your class."}
            </p>
          </header>

          <section className="next-step-card">
            <h2 style={{ fontSize: "1.15rem", marginBottom: "0.6rem" }}>
              {es ? "Unirme a una clase" : "Join a class"}
            </h2>
            <JoinClassForm lang={lang} />
          </section>

          <section>
            <div className="section-head">
              <div>
                <p className="eyebrow">{es ? "Mis clases" : "My classes"}</p>
                <h2 style={{ marginTop: "0.3rem" }}>{es ? "Grupos a los que perteneces" : "Groups you belong to"}</h2>
              </div>
            </div>
            {classes.length === 0 ? (
              <p className="small muted">
                {es
                  ? "Todavía no estás en ninguna clase. Pide un código a tu docente."
                  : "You are not in a class yet. Ask your educator for a code."}
              </p>
            ) : (
              <ul className="stack" style={{ listStyle: "none", padding: 0 }}>
                {classes.map((klass) => (
                  <li key={klass.id} style={{ borderTop: "1px solid var(--rule)", paddingTop: "0.7rem" }}>
                    <strong>{klass.name}</strong>
                    <span className="small muted">
                      {" "}
                      · {es ? "Docente" : "Educator"}: {klass.educator_name}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <div className="section-head">
              <div>
                <p className="eyebrow">{es ? "Trabajo asignado" : "Assigned work"}</p>
                <h2 style={{ marginTop: "0.3rem" }}>{es ? "Lo que tu clase está trabajando" : "What your class is working on"}</h2>
              </div>
            </div>
            {assignments.length === 0 ? (
              <p className="small muted">
                {es ? "Cuando tu docente asigne trabajo, aparecerá aquí." : "When your educator assigns work, it will appear here."}
              </p>
            ) : (
              <div className="stack">
                {assignments.map((assignment) => {
                  const milestone = assignment.milestone_id ? findMilestone(assignment.milestone_id) : undefined;
                  const path = getPath(assignment.path_id);
                  const title = milestone
                    ? pick(milestone.milestone.title, lang)
                    : path
                      ? pick(path.title, lang)
                      : assignment.path_id;
                  const href = milestone
                    ? `/learn/${assignment.path_id}/${milestone.milestone.id}`
                    : `/paths/${assignment.path_id}`;
                  const done = assignment.milestone_id
                    ? Boolean(assignment.completed)
                    : path
                      ? pathProgress(path, progress).finished
                      : false;
                  return (
                    <article key={assignment.id} className="next-step-card">
                      <div className="row-between" style={{ gap: "0.6rem", flexWrap: "wrap" }}>
                        <div>
                          <p className="eyebrow">{assignment.class_name}</p>
                          <h3 style={{ marginTop: "0.2rem" }}>{title}</h3>
                        </div>
                        <span className={`badge ${done ? "badge-ok" : "badge-warm"}`}>
                          {done ? (es ? "Completado" : "Completed") : es ? "Pendiente" : "To do"}
                        </span>
                      </div>
                      {assignment.note ? <p className="small">{assignment.note}</p> : null}
                      {assignment.due_at ? (
                        <p className="tiny muted">
                          {es ? "Entrega" : "Due"}: {formatDate(assignment.due_at, lang)}
                        </p>
                      ) : null}
                      <div className="row">
                        <Link className="btn btn-sm btn-primary" href={href}>
                          {es ? "Abrir" : "Open"}
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </AppShell>
    );
  }

  const classes = await listClassesForEducator(user.id);
  const classData = await Promise.all(
    classes.map(async (klass) => ({
      klass,
      students: await listClassStudents(klass.id),
      assignments: await listClassAssignments(klass.id),
    })),
  );

  return (
    <AppShell user={user} profile={profile} lang={lang}>
      <div className="stack-lg">
        <header>
          <p className="eyebrow">{es ? "Docente" : "Educator"}</p>
          <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", marginTop: "0.5rem" }}>
            {es ? "Tus clases" : "Your classes"}
          </h1>
          <p className="lede" style={{ marginTop: "0.8rem", maxWidth: "56ch" }}>
            {es
              ? "Crea una clase, comparte el código y asigna una ruta o un hito. Solo ves progreso, nunca notas."
              : "Create a class, share the code and assign a path or milestone. You see progress only, never grades."}
          </p>
        </header>

        <section className="next-step-card">
          <h2 style={{ fontSize: "1.15rem", marginBottom: "0.6rem" }}>
            {es ? "Crear una clase" : "Create a class"}
          </h2>
          <CreateClassForm lang={lang} />
        </section>

        {classes.length === 0 ? (
          <p className="small muted">
            {es ? "Aún no tienes clases. Crea la primera arriba." : "You have no classes yet. Create the first one above."}
          </p>
        ) : (
          classData.map(({ klass, students, assignments }) => (
            <section key={klass.id} className="stack" style={{ borderTop: "1px solid var(--rule)", paddingTop: "1.2rem" }}>
              <div className="row-between" style={{ flexWrap: "wrap", gap: "0.6rem" }}>
                <div>
                  <h2>{klass.name}</h2>
                  <p className="tiny muted">
                    {students.length} {es ? "estudiantes" : "students"} · {assignments.length}{" "}
                    {es ? "tareas" : "assignments"}
                  </p>
                </div>
                <span className="badge">
                  {es ? "Código" : "Code"}: <strong className="mono">{klass.join_code}</strong>
                </span>
              </div>

              <div className="stack" style={{ gap: "0.6rem" }}>
                <p className="eyebrow">{es ? "Asignar trabajo" : "Assign work"}</p>
                <AssignClassForm lang={lang} classId={klass.id} paths={pathOptions} />
              </div>

              {assignments.length > 0 ? (
                <div className="table-wrap">
                  <table className="table-stack">
                    <thead>
                      <tr>
                        <th scope="col">{es ? "Tarea" : "Assignment"}</th>
                        <th scope="col">{es ? "Nota" : "Note"}</th>
                        <th scope="col" style={{ textAlign: "right" }}>{es ? "Entrega" : "Due"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((assignment) => {
                        const milestone = assignment.milestone_id ? findMilestone(assignment.milestone_id) : null;
                        const path = getPath(assignment.path_id);
                        const title = milestone
                          ? pick(milestone.milestone.title, lang)
                          : path
                            ? pick(path.title, lang)
                            : assignment.path_id;
                        return (
                          <tr key={assignment.id}>
                            <th scope="row" style={{ fontWeight: 600 }}>{title}</th>
                            <td data-label={es ? "Nota" : "Note"}>{assignment.note || "—"}</td>
                            <td
                              className="mono"
                              data-label={es ? "Entrega" : "Due"}
                              style={{ textAlign: "right", fontSize: "0.66rem", color: "var(--ink-3)" }}
                            >
                              {assignment.due_at ? formatDate(assignment.due_at, lang).toUpperCase() : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}

              <div>
                <p className="eyebrow" style={{ marginBottom: "0.4rem" }}>{es ? "Estudiantes" : "Students"}</p>
                {students.length === 0 ? (
                  <p className="small muted">
                    {es
                      ? "Comparte el código para que se unan."
                      : "Share the code so students can join."}
                  </p>
                ) : (
                  <div className="table-wrap">
                    <table className="table-stack">
                      <thead>
                        <tr>
                          <th scope="col">{es ? "Nombre" : "Name"}</th>
                          <th scope="col">{es ? "Hitos completados / iniciados" : "Milestones completed / started"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((student) => (
                          <tr key={student.id}>
                            <th scope="row" style={{ fontWeight: 600 }}>
                              {student.name}
                              <span className="hint" style={{ display: "block", fontWeight: 400 }}>
                                {student.email}
                              </span>
                            </th>
                            <td className="mono">
                              {String(student.completed).padStart(2, "0")} / {String(student.started).padStart(2, "0")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          ))
        )}
      </div>
    </AppShell>
  );
}
