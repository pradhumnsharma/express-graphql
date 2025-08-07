const pool = require("../db");

class Product {
  constructor(id, name, price, stores, category) {
    this.id = id;
    this.name = name;
    this.price = price;
    this.stores = stores;
    this.category = category;
  }
}

/**
 * Resolvers for the GraphQL schema.
 * These functions handle the logic for fetching and manipulating data.
 */
const resolvers = {
  getProduct: async ({ id }) => {
    try {
      const query = `
    SELECT
      p.id AS product_id,
      p.name AS product_name,
      p.price,
      p.category,
      COALESCE(
        json_agg(
          json_build_object(
            'id', s.id,
            'name', s.name,
            'location', s.location
          )
        ) FILTER (WHERE s.id IS NOT NULL),
        '[]'
      ) AS stores
    FROM products p
    LEFT JOIN product_store ps ON p.id = ps.product_id
    LEFT JOIN stores s ON ps.store_id = s.id
    WHERE p.id = $1
    GROUP BY p.id;
  `;
      const { rows } = await pool.query(query, [id]);
      if (!rows[0]) {
        throw new Error(`Product with id ${id} not found`);
      }
      return new Product(
        rows[0].product_id,
        rows[0].product_name,
        rows[0].price,
        rows[0].stores,
        rows[0].category
      );
    } catch (error) {
      console.error(error);
      throw new Error(`Error fetching product with id ${id}`);
    }
  },
  createProduct: async ({ input }) => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const productInsertQuery = `
          INSERT INTO products (name, price, category)
          VALUES ($1, $2, $3)
          RETURNING id, name, price, category
        `;
      const productResult = await client.query(productInsertQuery, [
        input.name,
        input.price,
        input.category,
      ]);
      const product = productResult.rows[0];

      for (const store of input.stores) {
        const storeCheck = await client.query(
          `SELECT id FROM stores WHERE id = $1`,
          [store.id]
        );

        if (storeCheck.rows.length === 0) {
          // Insert the store if not found
          await client.query(
            `INSERT INTO stores (id, name, location) VALUES ($1, $2, $3)`,
            [store.id, store.name, store.location]
          );
        }

        // 3. Insert into product_store join table
        await client.query(
          `INSERT INTO product_store (product_id, store_id) VALUES ($1, $2)`,
          [product.id, store.id]
        );
      }

      await client.query("COMMIT");

      return {
        id: product.id,
        name: product.name,
        price: product.price,
        category: product.category,
        stores: input.stores,
      };
    } catch (err) {
      await client.query("ROLLBACK");
      console.error("Error creating product:", err);
      throw new Error("Failed to create product");
    } finally {
      client.release();
    }
  },
  removeProduct: async ({ id }) => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      await client.query(`DELETE FROM product_store WHERE product_id = $1`, [id]);

      const result = await client.query(`DELETE FROM products WHERE id = $1 RETURNING *`, [id]);

      await client.query("COMMIT");

      if (result.rowCount === 0) {
        throw new Error(`Product with id ${id} not found`);
      }

      return result.rows[0];
    } catch (err) {
      await client.query("ROLLBACK");
      console.error("Error removing product:", err);
      throw new Error(`Failed to remove product with id ${id}`);
    } finally {
      client.release();
    }
  },
  getAllProducts: async () => {
    try {
      const query = `
        SELECT
          p.id AS product_id,
          p.name AS product_name,
          p.price,
          p.category,
          COALESCE(
            json_agg(
              json_build_object(
                'id', s.id,
                'name', s.name,
                'location', s.location
              )
            ) FILTER (WHERE s.id IS NOT NULL),
            '[]'
          ) AS stores
        FROM products p
        LEFT JOIN product_store ps ON p.id = ps.product_id
        LEFT JOIN stores s ON ps.store_id = s.id
        GROUP BY p.id
        ORDER BY p.id;
      `;
      const { rows } = await pool.query(query);
      return rows.map(row => new Product(
        row.product_id,
        row.product_name,
        row.price,
        row.stores,
        row.category
      ));
    } catch (error) {
      console.error(error);
      throw new Error("Error fetching all products");
    }
  }
};

export default resolvers;
