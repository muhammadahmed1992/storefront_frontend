import Container from "@/components/ui/Container";
import { footerColumns } from "@/lib/home-data";

export default function Footer() {
  return (
    <footer className="bg-neutral-100 border-t">
      <Container>
        <section className="py-12 grid gap-5 grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
          {footerColumns.map((column) => (
            <div key={column.title}>
              <h6 className="mb-3">{column.title}</h6>
              <ul className="flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-secondary no-underline hover:underline">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </Container>
      <hr className="my-0 w-full border-0 border-t border-[#85858a] opacity-25" />
      <section className="text-center py-6">
        <p className="text-sm text-secondary">
          Copyright © 1995-2025 Ecommerce-ui Inc. All Rights Reserved
        </p>
      </section>
    </footer>
  );
}
