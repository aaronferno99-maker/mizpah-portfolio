// What "Download CV" prints. Phone numbers, addresses and referees' contact details stay out of it.
const Section = ({ title, items, render }) =>
  items?.length ? (
    <section>
      <h2>{title}</h2>
      <ul>
        {items.map((item, index) => (
          <li key={index}>{render(item)}</li>
        ))}
      </ul>
    </section>
  ) : null;

const publication = (item) => (
  <>
    {item.authors} <b>{item.title}</b> <i>{item.venue}</i>
  </>
);

export default function PrintCv({ data }) {
  const { profile } = data;
  return (
    <article className="print-cv">
      <h1>{profile.name}</h1>
      <p>{profile.role}</p>
      <p>{profile.institution}</p>
      <p>{profile.email} | mizpah360.in</p>
      <p>{profile.summary}</p>
      <Section title="Research interests" items={profile.researchInterests} render={(item) => item} />
      <Section
        title="Education"
        items={data.education}
        render={(item) => (
          <>
            <b>{item.degree}</b>, {item.institution} ({item.period}). {item.detail}
          </>
        )}
      />
      <Section
        title="Qualifying exams"
        items={data.qualifyingExams}
        render={(item) => (
          <>
            <b>{item.exam}</b>: {item.result}
          </>
        )}
      />
      <Section
        title="Experience"
        items={data.experience}
        render={(item) => (
          <>
            <b>{item.title}</b>, {item.organization} ({item.period}). {item.bullets?.join(' ')}
          </>
        )}
      />
      <Section title="Journal articles" items={data.journalArticles} render={publication} />
      <Section title="Book chapters and proceedings" items={data.proceedingsChapters} render={publication} />
      <Section title="ICSSR and creative work" items={data.icssrAndCreative} render={publication} />
      <Section
        title="Papers presented"
        items={data.papersPresented}
        render={(item) => (
          <>
            <b>{item.title}</b> {item.forum}
          </>
        )}
      />
      <Section
        title="Talks and projects"
        items={data.talksAndProjects}
        render={(item) => (
          <>
            <b>{item.title}</b>, {item.institution} ({item.date})
          </>
        )}
      />
      <Section
        title="Awards"
        items={data.awards}
        render={(item) => (
          <>
            {item.title} ({item.date})
          </>
        )}
      />
      <Section
        title="Certifications"
        items={data.certifications}
        render={(item) => (
          <>
            {item.course}, {item.provider} ({item.year})
          </>
        )}
      />
      <Section title="Faculty development programmes" items={data.fdps} render={(item) => item} />
      <Section title="Workshops" items={data.workshops} render={(item) => item} />
      <Section title="Positions and memberships" items={data.positionsAndMemberships} render={(item) => item} />
    </article>
  );
}
